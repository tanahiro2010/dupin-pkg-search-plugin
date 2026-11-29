import type { PackageManager, PackageResult } from '../types.ts';
import { getJson, limitParam, records, searchParam, stringField } from '../http.ts';

function gemResult(value: Record<string, unknown>): PackageResult | null {
	const name = stringField(value.name);
	if (!name) return null;
	const metadata = value.metadata !== null && typeof value.metadata === 'object'
		? value.metadata as Record<string, unknown>
		: {};
	return {
		name,
		version: stringField(value.version),
		description: stringField(value.info) ?? stringField(value.description),
		url: `https://rubygems.org/gems/${encodeURIComponent(name)}`,
		homepage: stringField(metadata.homepage_uri),
		repository: stringField(metadata.source_code_uri),
		documentation: stringField(metadata.documentation_uri),
	};
}

export const gemManager: PackageManager = {
	id: 'gem',
	label: 'RubyGems / gem',
	searchUrl: (query) => `https://rubygems.org/search?query=${searchParam(query)}`,
	normalizeName: (name) => name.toLowerCase(),
	installCommand: (result) => `gem install ${result.name}`,
	async search(query, limit, fetch) {
		const url = `https://rubygems.org/api/v1/search.json?query=${searchParam(query)}&page=1`;
		return records(await getJson(fetch, url)).slice(0, limitParam(limit)).map(gemResult).filter((result): result is PackageResult => result !== null);
	},
};
