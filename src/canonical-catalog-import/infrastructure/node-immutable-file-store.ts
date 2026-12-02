import { randomUUID } from 'node:crypto';
import { link, mkdir, open, readFile, unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export async function storeImmutableFile(
	destinationPath: string,
	bytes: Uint8Array,
	conflictError: () => Error,
): Promise<'copied' | 'existing'> {
	const existing = await readExisting(destinationPath);
	if (existing !== null) {
		verifyExisting(existing, bytes, conflictError);
		return 'existing';
	}
	const directory = dirname(destinationPath);
	await mkdir(directory, { recursive: true });
	const pendingPath = join(directory, `.immutable-${randomUUID()}`);
	const pending = await open(pendingPath, 'wx');
	try {
		try {
			await pending.writeFile(bytes);
			await pending.sync();
		} finally {
			await pending.close();
		}
		try {
			await link(pendingPath, destinationPath);
		} catch (error) {
			if (!isNodeError(error, 'EEXIST')) throw error;
			verifyExisting(await readFile(destinationPath), bytes, conflictError);
			return 'existing';
		}
		return 'copied';
	} finally {
		await unlink(pendingPath);
	}
}

async function readExisting(path: string): Promise<Uint8Array | null> {
	try {
		return await readFile(path);
	} catch (error) {
		if (isNodeError(error, 'ENOENT')) return null;
		throw error;
	}
}

function verifyExisting(
	existing: Uint8Array,
	source: Uint8Array,
	conflictError: () => Error,
): void {
	if (
		existing.byteLength !== source.byteLength ||
		Buffer.compare(existing, source) !== 0
	) {
		throw conflictError();
	}
}

function isNodeError(error: unknown, code: string): boolean {
	return error instanceof Error && 'code' in error && error.code === code;
}
