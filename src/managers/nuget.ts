import type { PackageManager, PackageResult } from '../types.ts';
import { getJson, limitParam, records, searchParam, stringField } from '../http.ts';

function nugetResult(value: Record<string, unknown>): PackageResult | null {
	const name = stringField(value.id);
	if (!name) return null;
	return {
		name,
		version: stringField(value.version),
		description: stringField(value.description),
		url: `https://www.nuget.org/packages/${encodeURIComponent(name)}`,
		homepage: stringField(value.projectUrl),
		documentation: stringField(value.projectUrl),
	};
}

export const nugetManager: PackageManager = {
	id: 'nuget',
	label: 'NuGet',
	searchUrl: (query) => `https://www.nuget.org/packages?q=${searchParam(query)}`,
	normalizeName: (name) => name.toLowerCase(),
	installCommand: (result) => `dotnet add package ${result.name}`,
	async search(query, limit, fetch) {
		const url = `https://api-v2v3search-0.nuget.org/query?q=${searchParam(query)}&take=${limitParam(limit)}&prerelease=false&semVerLevel=2.0.0`;
		const payload = await getJson(fetch, url, { Accept: 'application/json' });
		const object = payload !== null && typeof payload === 'object' ? payload as Record<string, unknown> : {};
		return records(object.data).map(nugetResult).filter((result): result is PackageResult => result !== null);
	},
};
