import { http } from 'dupin';
import type { Item, SearchContext } from 'dupin';
import { getManager, managerNames } from './managers/index.ts';
import { parseQuery } from './query.ts';
import { messageItem, renderResults } from './results.ts';

const RESULT_LIMIT = 10;

export async function search(input: string, context: SearchContext): Promise<Item[]> {
	const parsed = parseQuery(input);
	if (!parsed.managerId) {
		return [messageItem('Search packages by manager', `Try: pkg-s npm react · pkg-s pip requests · ${managerNames()}`)];
	}
	const manager = getManager(parsed.managerId);
	if (!manager) return [messageItem('Unknown package manager', `Supported: ${managerNames()}`)];
	if (!parsed.query) return [messageItem(`Search ${manager.label} packages`, `Type a package name or keyword after “${manager.id}”.`)];
	if (parsed.query.length > 100) return [messageItem('Search query is too long', 'Keep the query under 100 characters.')];

	const limit = Math.min(RESULT_LIMIT, Math.max(1, context.limit));
	try {
		const results = await manager.search(parsed.query, limit, http.fetch);
		return renderResults(manager, parsed.query, results, limit);
	} catch (error) {
		const reason = error instanceof Error ? error.message : 'The registry could not be searched.';
		return [messageItem(`Could not search ${manager.label}`, reason, manager.searchUrl(parsed.query))];
	}
}
