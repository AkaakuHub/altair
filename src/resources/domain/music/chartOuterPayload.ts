import { createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import { decodeLz4Frame } from '@akaakuhub/link-like-asset-core/lz4Frame.ts';
import { rawAssetKeyInput } from '@akaakuhub/link-like-asset-core/rawAsset.ts';
import { catalogChecksum } from '../assets/catalogChecksum.ts';

export type ChartOuterPayload = {
	payload: Uint8Array;
	size: number;
	checksum: string;
};

export function encodeEncryptedLz4Asset(
	content: Uint8Array,
	label: string,
	encryptionSalt: bigint,
): ChartOuterPayload {
	if (!/^[\x20-\x7e]+$/.test(label)) {
		throw new Error('Chart asset label must be ASCII');
	}
	const frame = encodeUncompressedLz4Frame(content);
	const size = Math.ceil((frame.length + 1) / 16) * 16;
	const { key, iv } = deriveRawAssetKeys(label, encryptionSalt, size);
	const cipher = createCipheriv('aes-128-cbc', key, iv);
	const payload = Buffer.concat([cipher.update(frame), cipher.final()]);
	if (payload.length !== size) {
		throw new Error('Chart ciphertext size calculation failed');
	}
	return { payload, size, checksum: catalogChecksum(payload).toString() };
}

export function decodeEncryptedLz4Asset(
	payload: Uint8Array,
	label: string,
	encryptionSalt: bigint,
): Uint8Array {
	const { key, iv } = deriveRawAssetKeys(label, encryptionSalt, payload.length);
	const decipher = createDecipheriv('aes-128-cbc', key, iv);
	const frame = Buffer.concat([decipher.update(payload), decipher.final()]);
	return decodeLz4Frame(frame);
}

function deriveRawAssetKeys(
	label: string,
	encryptionSalt: bigint,
	size: number,
): { key: Uint8Array; iv: Uint8Array } {
	const digest = createHash('sha256')
		.update(rawAssetKeyInput(label, encryptionSalt, size))
		.digest();
	return { key: digest.subarray(0, 16), iv: digest.subarray(16) };
}

export function encodeUncompressedLz4Frame(content: Uint8Array): Uint8Array {
	const descriptor = Buffer.alloc(10);
	descriptor[0] = 0x68;
	descriptor[1] = 0x40;
	descriptor.writeBigUInt64LE(BigInt(content.length), 2);
	const headerChecksum = (Bun.hash.xxHash32(descriptor) >>> 8) & 0xff;
	const blocks: Buffer[] = [
		Buffer.from([0x04, 0x22, 0x4d, 0x18]),
		descriptor,
		Buffer.from([headerChecksum]),
	];
	for (let offset = 0; offset < content.length; offset += 65536) {
		const block = content.subarray(offset, offset + 65536);
		const blockSize = Buffer.alloc(4);
		blockSize.writeUInt32LE((block.length | 0x80000000) >>> 0);
		blocks.push(blockSize, Buffer.from(block));
	}
	blocks.push(Buffer.alloc(4));
	return Buffer.concat(blocks);
}
