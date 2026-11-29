import type { PackageManager, PackageResult } from '../types.ts';
import { getJson, limitParam, records, searchParam, stringField } from '../http.ts';

function normalizePypiName(name: string): string {
	return name.toLowerCase().replace(/[-_.]+/gu, '-');
}

function pipResult(value: Record<string, unknown>): PackageResult | null {
	const name = stringField(value.name);
	if (!name) return null;
	return {
		name,
		version: stringField(value.latest_release_number),
		description: stringField(value.description),
		url: `https://pypi.org/project/${encodeURIComponent(name)}/`,
		homepage: stringField(value.homepage),
		repository: stringField(value.repository_url),
		documentation: stringField(value.documentation_url),
	};
}

export const pipManager: PackageManager = {
	id: 'pip',
	label: 'PyPI / pip',
	attribution: 'via ecosyste.ms',
	searchUrl: (query) => `https://pypi.org/search/?q=${searchParam(query)}`,
	normalizeName: normalizePypiName,
	installCommand: (result) => `pip install ${result.name}`,
	async search(query, limit, fetch) {
		const url = `https://packages.ecosyste.ms/api/v1/packages/lookup?ecosystem=pypi&name=${searchParam(query)}&per_page=${limitParam(limit)}`;
		const payload = await getJson(fetch, url, { Accept: 'application/json' });
		return records(payload)
			.map(pipResult)
			.filter((result): result is PackageResult => result !== null)
			.filter((result) => normalizePypiName(result.name) === normalizePypiName(query));
	},
};
