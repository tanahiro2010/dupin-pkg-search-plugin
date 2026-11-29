import type { HttpFetch } from './types.ts';

export class RegistryError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'RegistryError';
	}
}

export async function getJson(fetch: HttpFetch, url: string, headers?: Record<string, string>): Promise<unknown> {
	let response;
	try {
		response = await fetch(url, { method: 'GET', headers });
	} catch {
		throw new RegistryError('The registry could not be reached. Check your connection and try again.');
	}

	if (!response.ok) {
		if (response.status === 429) {
			throw new RegistryError('The registry is receiving too many requests. Try again shortly.');
		}
		throw new RegistryError(`The registry returned HTTP ${response.status}.`);
	}
	if (response.truncated) {
		throw new RegistryError('The registry response was too large to read.');
	}

	try {
		return await response.json();
	} catch {
		throw new RegistryError('The registry returned data that could not be read.');
	}
}

export function record(value: unknown): Record<string, unknown> | null {
	return value !== null && typeof value === 'object' && !Array.isArray(value)
		? value as Record<string, unknown>
		: null;
}

export function records(value: unknown): Record<string, unknown>[] {
	return Array.isArray(value)
		? value.map(record).filter((entry): entry is Record<string, unknown> => entry !== null)
		: [];
}

export function stringField(value: unknown): string | undefined {
	return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export function nestedString(value: Record<string, unknown>, key: string): string | undefined {
	return stringField(value[key]);
}

export function searchParam(value: string): string {
	return encodeURIComponent(value.trim());
}

export function limitParam(limit: number): number {
	return Math.max(1, Math.min(20, Math.floor(limit)));
}
