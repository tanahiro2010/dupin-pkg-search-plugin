import type { PackageManager, PackageResult } from '../types.ts';
import { getJson, limitParam, record, records, searchParam, stringField } from '../http.ts';

function npmResult(value: Record<string, unknown>): PackageResult | null {
	const pkg = record(value.package);
	if (!pkg) return null;
	const name = stringField(pkg.name);
	if (!name) return null;
	const links = record(pkg.links) ?? {};
	return {
		name,
		version: stringField(pkg.version),
		description: stringField(pkg.description),
		url: `https://www.npmjs.com/package/${name.split('/').map(encodeURIComponent).join('/')}`,
		homepage: stringField(links.homepage),
		repository: stringField(links.repository),
		documentation: stringField(links.homepage),
	};
}

export const npmManager: PackageManager = {
	id: 'npm',
	label: 'npm',
	searchUrl: (query) => `https://www.npmjs.com/search?q=${searchParam(query)}`,
	normalizeName: (name) => name.toLowerCase(),
	installCommand: (result) => `npm install ${result.name}`,
	async search(query, limit, fetch) {
		const url = `https://registry.npmjs.org/-/v1/search?text=${searchParam(query)}&size=${limitParam(limit)}`;
		const payload = record(await getJson(fetch, url));
		return records(payload?.objects).map(npmResult).filter((result): result is PackageResult => result !== null);
	},
};
