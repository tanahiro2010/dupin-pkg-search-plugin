import type { HttpResponse } from 'dupin';

export type HttpFetch = (
	url: string,
	init?: { method?: 'GET'; headers?: Record<string, string> },
) => Promise<HttpResponse>;

export interface PackageResult {
	name: string;
	version?: string;
	description?: string;
	url: string;
	homepage?: string;
	repository?: string;
	documentation?: string;
	/** A second name used for exact matching, such as a Maven artifactId. */
	matchName?: string;
}

export interface PackageManager {
	readonly id: string;
	readonly label: string;
	readonly attribution?: string;
	search(query: string, limit: number, fetch: HttpFetch): Promise<PackageResult[]>;
	searchUrl(query: string): string;
	normalizeName(name: string): string;
	installCommand(result: PackageResult): string;
}
