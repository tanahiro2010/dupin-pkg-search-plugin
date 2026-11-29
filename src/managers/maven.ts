import type { PackageManager, PackageResult } from '../types.ts';
import { getJson, limitParam, records, searchParam, stringField } from '../http.ts';

function mavenResult(value: Record<string, unknown>): PackageResult | null {
	const group = stringField(value.g);
	const artifact = stringField(value.a);
	if (!group || !artifact) return null;
	const name = `${group}:${artifact}`;
	const version = stringField(value.latestVersion);
	return {
		name,
		matchName: artifact,
		version,
		description: stringField(value.description),
		url: `https://central.sonatype.com/artifact/${encodeURIComponent(group)}/${encodeURIComponent(artifact)}`,
	};
}

export const mavenManager: PackageManager = {
	id: 'maven',
	label: 'Maven Central',
	searchUrl: (query) => `https://central.sonatype.com/search?q=${searchParam(query)}`,
	normalizeName: (name) => name,
	installCommand: (result) => `mvn dependency:get -Dartifact=${result.name}${result.version ? `:${result.version}` : ''}`,
	async search(query, limit, fetch) {
		const url = `https://search.maven.org/solrsearch/select?q=${searchParam(query)}&rows=${limitParam(limit)}&wt=json`;
		const payload = await getJson(fetch, url, { Accept: 'application/json' });
		const response = payload !== null && typeof payload === 'object' ? (payload as Record<string, unknown>).response : null;
		const docs = response !== null && typeof response === 'object' ? (response as Record<string, unknown>).docs : null;
		return records(docs).map(mavenResult).filter((result): result is PackageResult => result !== null);
	},
};
