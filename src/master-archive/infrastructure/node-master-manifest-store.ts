import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { storeImmutableFile } from '../../canonical-catalog-import/infrastructure/node-immutable-file-store.ts';
import type { SavedMasterVersionsImportPorts } from '../application/saved-master-versions-import-service.ts';

type ManifestStore = SavedMasterVersionsImportPorts['manifestStore'];

export class NodeMasterManifestStore implements ManifestStore {
	constructor(private readonly archiveRoot: string) {}

	async writeCatalog(
		manifest: Parameters<ManifestStore['writeCatalog']>[0],
	): Promise<void> {
		await writeImmutableJson(
			masterManifestPath({
				archiveRoot: this.archiveRoot,
				directory: 'catalog-manifests',
				platform: manifest.platform,
				resourceVersion: manifest.resourceVersion,
			}),
			manifest,
		);
	}

	async writeVerified(
		manifest: Parameters<ManifestStore['writeVerified']>[0],
	): Promise<void> {
		await writeImmutableJson(
			masterManifestPath({
				archiveRoot: this.archiveRoot,
				directory: 'manifests',
				platform: manifest.platform,
				resourceVersion: manifest.resourceVersion,
			}),
			manifest,
		);
	}
}

export function masterManifestPath(input: {
	archiveRoot: string;
	directory: 'catalog-manifests' | 'manifests';
	platform: 'android' | 'ios';
	resourceVersion: string;
}): string {
	const id = createHash('sha256').update(input.resourceVersion).digest('hex');
	return join(input.archiveRoot, input.directory, input.platform, `${id}.json`);
}

async function writeImmutableJson(path: string, value: unknown): Promise<void> {
	const bytes = new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
	await storeImmutableFile(
		path,
		bytes,
		() => new Error(`Master manifest already differs: ${path}`),
	);
}
