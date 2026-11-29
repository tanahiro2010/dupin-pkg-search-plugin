import type { Item } from 'dupin';
import type { PackageManager, PackageResult } from './types.ts';

const MAX_DESCRIPTION = 60;

function shorten(value: string | undefined): string | undefined {
	if (!value) return undefined;
	const oneLine = value.replace(/\s+/gu, ' ').trim();
	return oneLine.length > MAX_DESCRIPTION ? `${oneLine.slice(0, MAX_DESCRIPTION - 1)}…` : oneLine;
}

export function exactMatch(manager: PackageManager, query: string, result: PackageResult): boolean {
	const normalizedQuery = manager.normalizeName(query);
	return [result.name, result.matchName]
		.some((name) => name !== undefined && manager.normalizeName(name) === normalizedQuery);
}

function safeWebUrl(value: string | undefined): string | undefined {
	return value && /^https?:\/\//iu.test(value) && !/[\s\u0000-\u001f]/u.test(value) ? value : undefined;
}

export function packageItem(manager: PackageManager, result: PackageResult, isExact: boolean): Item {
	const parts = [manager.label.slice(0, 20), manager.attribution, result.version ? `v${result.version.slice(0, 24)}` : undefined, shorten(result.description)]
		.filter((part): part is string => Boolean(part));
	const actions: NonNullable<Item['actions']> = [
		{ title: 'Copy install command', copy: manager.installCommand(result) },
	];
	const documentation = safeWebUrl(result.documentation);
	const repository = safeWebUrl(result.repository);
	const homepage = safeWebUrl(result.homepage);
	if (documentation && documentation !== result.url) actions.push({ title: 'Open documentation', open: documentation });
	if (repository && repository !== result.url) actions.push({ title: 'Open repository', open: repository });
	if (homepage && homepage !== result.url && homepage !== documentation && homepage !== repository) {
		actions.push({ title: 'Open project homepage', open: homepage });
	}
	return {
		title: result.name.slice(0, 100),
		subtitle: parts.join(' · '),
		url: result.url,
		accessories: isExact ? [{ tag: 'Exact match' }] : undefined,
		actions,
	};
}

export function renderResults(manager: PackageManager, query: string, results: PackageResult[], limit: number): Item[] {
	const exact = results.filter((result) => exactMatch(manager, query, result));
	const similar = results.filter((result) => !exactMatch(manager, query, result));
	const rows = [
		...exact.map((result) => packageItem(manager, result, true)),
		...similar.map((result) => packageItem(manager, result, false)),
	];
	if (exact.length > 0) return rows.slice(0, limit);
	if (rows.length > 0) {
		return [
			messageItem(`No exact match for “${query}”`, `Showing similar ${manager.label} packages.`),
			...rows.slice(0, Math.max(0, limit - 1)),
		];
	}
	return [messageItem(`No ${manager.label} package found`, 'Try a different query or search the registry.', manager.searchUrl(query))];
}

export function messageItem(title: string, subtitle: string, url?: string): Item {
	return {
		title,
		subtitle,
		actions: url ? [{ title: 'Search registry', open: url }] : undefined,
	};
}
