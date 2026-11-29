import type { PackageManager } from '../types.ts';
import { cargoManager } from './cargo.ts';
import { composerManager } from './composer.ts';
import { gemManager } from './gem.ts';
import { goManager } from './go.ts';
import { mavenManager } from './maven.ts';
import { npmManager } from './npm.ts';
import { pipManager } from './pip.ts';
import { nugetManager } from './nuget.ts';

export const managers: readonly PackageManager[] = [
	npmManager, pipManager, gemManager, cargoManager,
	goManager, mavenManager, nugetManager, composerManager,
];

const managerById = new Map(managers.map((manager) => [manager.id, manager]));

export function getManager(id: string): PackageManager | undefined {
	return managerById.get(id);
}

export function managerNames(): string {
	return managers.map((manager) => manager.id).join(', ');
}
