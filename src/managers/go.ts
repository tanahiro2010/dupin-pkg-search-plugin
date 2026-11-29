import type { PackageManager, PackageResult } from '../types.ts';
import { getJson, limitParam, records, searchParam, stringField } from '../http.ts';

function goResult(value: Record<string, unknown>): PackageResult | null {
	const name = stringField(value.name);
	if (!name) return null;
	return {
		name,
		version: stringField(value.latest_release_number),
		description: stringField(value.description),
		url: `https://pkg.go.dev/${name.split('/').map(encodeURIComponent).join('/')}`,
		homepage: stringField(value.homepage),
		repository: stringField(value.repository_url),
		documentation: stringField(value.documentation_url),
	};
}

export const goManager: PackageManager = {
	id: 'go',
	label: 'Go Modules',
	attribution: 'via ecosyste.ms',
	searchUrl: (query) => `https://pkg.go.dev/search?q=${searchParam(query)}`,
	normalizeName: (name) => name,
	installCommand: (result) => `go get ${result.name}@latest`,
	async search(query, limit, fetch) {
		const url = `https://packages.ecosyste.ms/api/v1/packages/lookup?ecosystem=go&name=${searchParam(query)}&per_page=${limitParam(limit)}`;
		const payload = await getJson(fetch, url, { Accept: 'application/json' });
		return records(payload).map(goResult).filter((result): result is PackageResult => result !== null);
	},
};
