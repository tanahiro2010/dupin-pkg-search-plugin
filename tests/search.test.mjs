import assert from 'node:assert/strict';
import test from 'node:test';

import { managers, getManager, managerNames } from '../src/managers/index.ts';
import { cargoManager } from '../src/managers/cargo.ts';
import { composerManager } from '../src/managers/composer.ts';
import { gemManager } from '../src/managers/gem.ts';
import { goManager } from '../src/managers/go.ts';
import { mavenManager } from '../src/managers/maven.ts';
import { npmManager } from '../src/managers/npm.ts';
import { pipManager } from '../src/managers/pip.ts';
import { nugetManager } from '../src/managers/nuget.ts';
import { parseQuery } from '../src/query.ts';
import { exactMatch, renderResults } from '../src/results.ts';

function mockFetch(payload, { status = 200, truncated = false, error = null } = {}) {
	const calls = [];
	const fetch = async (url, init) => {
		calls.push({ url, init });
		return {
			ok: status >= 200 && status < 300,
			status,
			truncated,
			json: async () => {
				if (error) throw error;
				return payload;
			},
		};
	};
	return { fetch, calls };
}

test('parses manager and keeps the rest of the input as the search query', () => {
	assert.deepEqual(parseQuery(''), { managerId: null, query: '' });
	assert.deepEqual(parseQuery(' NPM   @types/node '), { managerId: 'npm', query: '@types/node' });
	assert.deepEqual(parseQuery('maven org.example:core tools'), { managerId: 'maven', query: 'org.example:core tools' });
	assert.deepEqual(parseQuery('cargo'), { managerId: 'cargo', query: '' });
});

test('registers all eight managers under their command names', () => {
	assert.deepEqual(managers.map(({ id }) => id), ['npm', 'pip', 'gem', 'cargo', 'go', 'maven', 'nuget', 'composer']);
	assert.equal(getManager('npm'), npmManager);
	assert.equal(getManager('unknown'), undefined);
	assert.match(managerNames(), /composer/u);
});

test('normalizes exact package names according to each manager', () => {
	assert.equal(exactMatch(pipManager, 'some_package.name', { name: 'some-package_name', url: '' }), true);
	assert.equal(exactMatch(npmManager, '@types/node', { name: '@types/Node', url: '' }), true);
	assert.equal(exactMatch(mavenManager, 'commons-lang3', { name: 'org.apache.commons:commons-lang3', matchName: 'commons-lang3', url: '' }), true);
	assert.equal(exactMatch(mavenManager, 'org.apache.commons:commons-lang3', { name: 'org.apache.commons:commons-lang3', matchName: 'commons-lang3', url: '' }), true);
	assert.equal(exactMatch(goManager, 'github.com/acme/tool', { name: 'github.com/Acme/tool', url: '' }), false);
});

test('orders exact matches first and labels similar results when there is no exact match', () => {
	const results = [
		{ name: 'react-router', version: '7.0.0', description: 'Router', url: 'https://www.npmjs.com/package/react-router' },
		{ name: 'react', version: '19.0.0', description: 'UI library', url: 'https://www.npmjs.com/package/react' },
	];
	const exactRows = renderResults(npmManager, 'react', results, 10);
	assert.equal(exactRows[0].title, 'react');
	assert.deepEqual(exactRows[0].accessories, [{ tag: 'Exact match' }]);
	assert.deepEqual(exactRows[0].actions?.[0], { title: 'Copy install command', copy: 'npm install react' });

	const similarRows = renderResults(npmManager, 'reacts', [results[0]], 10);
	assert.match(similarRows[0].title, /No exact match/u);
	assert.equal(similarRows[1].title, 'react-router');
	assert.equal(similarRows.length, 2);

	const none = renderResults(pipManager, 'missing', [], 10);
	assert.equal(none[0].title, 'No PyPI / pip package found');
	assert.deepEqual(none[0].actions, [{ title: 'Search registry', open: 'https://pypi.org/search/?q=missing' }]);
});

test('maps registry responses to the shared package result shape', async (t) => {
	const fixtures = [
		{
			manager: npmManager,
			query: 'react',
			payload: { objects: [{ package: { name: 'react', version: '19.0.0', description: 'UI', links: { npm: 'https://www.npmjs.com/package/react', repository: 'https://github.com/facebook/react' } } }] },
			name: 'react',
			version: '19.0.0',
			command: 'npm install react',
		},
		{
			manager: pipManager,
			query: 'numpy',
			payload: [{ name: 'numpy', ecosystem: 'pypi', latest_release_number: '2.3.0', description: 'Arrays', registry_url: 'https://pypi.org/project/numpy/' }],
			name: 'numpy',
			version: '2.3.0',
			command: 'pip install numpy',
		},
		{
			manager: gemManager,
			query: 'rails',
			payload: [{ name: 'rails', version: '8.0.0', info: 'Web framework', metadata: { source_code_uri: 'https://github.com/rails/rails' } }],
			name: 'rails',
			version: '8.0.0',
			command: 'gem install rails',
		},
		{
			manager: cargoManager,
			query: 'serde',
			payload: { crates: [{ name: 'serde', max_version: '1.0.0', description: 'Serialization', repository: 'https://github.com/serde-rs/serde' }] },
			name: 'serde',
			version: '1.0.0',
			command: 'cargo add serde',
		},
		{
			manager: goManager,
			query: 'github.com/stretchr/testify',
			payload: [{ name: 'github.com/stretchr/testify', ecosystem: 'go', latest_release_number: '1.9.0', description: 'Assertions' }],
			name: 'github.com/stretchr/testify',
			version: '1.9.0',
			command: 'go get github.com/stretchr/testify@latest',
		},
		{
			manager: mavenManager,
			query: 'commons-lang3',
			payload: { response: { docs: [{ g: 'org.apache.commons', a: 'commons-lang3', latestVersion: '3.17.0' }] } },
			name: 'org.apache.commons:commons-lang3',
			version: '3.17.0',
			command: 'mvn dependency:get -Dartifact=org.apache.commons:commons-lang3:3.17.0',
		},
		{
			manager: nugetManager,
			query: 'Newtonsoft.Json',
			payload: { data: [{ id: 'Newtonsoft.Json', version: '13.0.3', description: 'JSON framework', projectUrl: 'https://www.newtonsoft.com/json' }] },
			name: 'Newtonsoft.Json',
			version: '13.0.3',
			command: 'dotnet add package Newtonsoft.Json',
		},
		{
			manager: composerManager,
			query: 'monolog/monolog',
			payload: { results: [{ name: 'monolog/monolog', description: 'Logging', url: 'https://packagist.org/packages/monolog/monolog' }] },
			name: 'monolog/monolog',
			command: 'composer require monolog/monolog',
		},
	];

	for (const fixture of fixtures) {
		await t.test(fixture.manager.id, async () => {
			const { fetch, calls } = mockFetch(fixture.payload);
			const [result] = await fixture.manager.search(fixture.query, 10, fetch);
			assert.equal(result.name, fixture.name);
			assert.equal(result.version, fixture.version);
			assert.equal(fixture.manager.installCommand(result), fixture.command);
			assert.ok(new URL(result.url).hostname);
			assert.equal(calls.length, 1);
		});
	}
});

test('filters ecosyste.ms package lookup to the exact PyPI or Go name', async () => {
	const payload = [
		{ name: 'numpy', ecosystem: 'pypi', latest_release_number: '2.3.0' },
		{ name: 'numpy-helper', ecosystem: 'pypi', latest_release_number: '1.0.0' },
	];
	const { fetch } = mockFetch(payload);
	const results = await pipManager.search('numpy', 10, fetch);
	assert.deepEqual(results.map(({ name }) => name), ['numpy']);
});

test('uses bounded result counts and required registry request parameters', async () => {
	const { fetch, calls } = mockFetch({ crates: [] });
	await cargoManager.search('serde', 200, fetch);
	assert.match(calls[0].url, /per_page=20/u);
	assert.equal(calls[0].init.headers['User-Agent'].startsWith('dupin-pkg-search/'), true);
});

test('omits non-HTTP documentation and repository links from actions', () => {
	const item = renderResults(npmManager, 'react', [{
		name: 'react',
		url: 'https://www.npmjs.com/package/react',
		documentation: 'javascript:alert(1)',
		repository: 'file:///etc/passwd',
	}], 10)[0];
	assert.deepEqual(item.actions, [{ title: 'Copy install command', copy: 'npm install react' }]);
});

test('reports unreachable, rate-limited, oversized, and malformed API responses', async (t) => {
	const failureCases = [
		['malformed JSON', mockFetch(null, { error: new Error('invalid JSON') }).fetch, /could not be read/u],
		['rate limit', mockFetch(null, { status: 429 }).fetch, /too many requests/u],
		['oversized body', mockFetch(null, { truncated: true }).fetch, /too large/u],
	];
	for (const [label, fetch, expected] of failureCases) {
		await t.test(label, async () => {
			await assert.rejects(() => npmManager.search('react', 10, fetch), expected);
		});
	}
	await t.test('network error', async () => {
		await assert.rejects(() => npmManager.search('react', 10, async () => { throw new Error('offline'); }), /could not be reached/u);
	});
});
