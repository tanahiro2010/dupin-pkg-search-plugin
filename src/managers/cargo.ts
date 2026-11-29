import type { PackageManager, PackageResult } from '../types.ts';
import { getJson, limitParam, records, searchParam, stringField } from '../http.ts';

function cargoResult(value: Record<string, unknown>): PackageResult | null {
	const name = stringField(value.name);
	if (!name) return null;
	return {
		name,
		version: stringField(value.max_version),
		description: stringField(value.description),
		url: `https://crates.io/crates/${encodeURIComponent(name)}`,
		homepage: stringField(value.homepage),
		repository: stringField(value.repository),
		documentation: stringField(value.documentation),
	};
}

export const cargoManager: PackageManager = {
	id: 'cargo',
	label: 'crates.io / Cargo',
	searchUrl: (query) => `https://crates.io/search?q=${searchParam(query)}`,
	normalizeName: (name) => name.toLowerCase(),
	installCommand: (result) => `cargo add ${result.name}`,
	async search(query, limit, fetch) {
		const url = `https://crates.io/api/v1/crates?q=${searchParam(query)}&per_page=${limitParam(limit)}`;
		const payload = await getJson(fetch, url, {
			Accept: 'application/json',
			'User-Agent': 'dupin-pkg-search/0.1 (https://github.com/tanahiro2010/dupin-pkg-search-plugin)',
		});
		const object = payload !== null && typeof payload === 'object' ? payload as Record<string, unknown> : {};
		return records(object.crates).map(cargoResult).filter((result): result is PackageResult => result !== null);
	},
};
