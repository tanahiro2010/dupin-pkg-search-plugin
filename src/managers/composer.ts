import type { PackageManager, PackageResult } from '../types.ts';
import { getJson, limitParam, records, searchParam, stringField } from '../http.ts';

function composerResult(value: Record<string, unknown>): PackageResult | null {
	const name = stringField(value.name);
	if (!name) return null;
	return {
		name,
		description: stringField(value.description),
		url: `https://packagist.org/packages/${name.split('/').map(encodeURIComponent).join('/')}`,
		repository: stringField(value.repository),
	};
}

export const composerManager: PackageManager = {
	id: 'composer',
	label: 'Packagist / Composer',
	searchUrl: (query) => `https://packagist.org/?query=${searchParam(query)}`,
	normalizeName: (name) => name.toLowerCase(),
	installCommand: (result) => `composer require ${result.name}`,
	async search(query, limit, fetch) {
		const url = `https://packagist.org/search.json?q=${searchParam(query)}&per_page=${limitParam(limit)}`;
		const payload = await getJson(fetch, url, { Accept: 'application/json' });
		const object = payload !== null && typeof payload === 'object' ? payload as Record<string, unknown> : {};
		return records(object.results).map(composerResult).filter((result): result is PackageResult => result !== null);
	},
};
