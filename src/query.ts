export interface ParsedQuery {
	managerId: string | null;
	query: string;
}

export function parseQuery(input: string): ParsedQuery {
	const trimmed = input.trim();
	if (!trimmed) return { managerId: null, query: '' };
	const firstSpace = trimmed.search(/\s/u);
	if (firstSpace === -1) return { managerId: trimmed.toLowerCase(), query: '' };
	return {
		managerId: trimmed.slice(0, firstSpace).toLowerCase(),
		query: trimmed.slice(firstSpace).trim(),
	};
}
