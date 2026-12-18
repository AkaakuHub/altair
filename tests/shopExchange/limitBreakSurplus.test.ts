import { expect, test } from 'bun:test';
import { surplusByRarity } from '../../src/v1/route-support/limit-break-surplus.ts';

const costs = [1, 2, 3, 4].flatMap((step) =>
	[1, 2, 3].map((series) => ({
		series,
		step,
		rarity: 3,
		cost: 25,
		itemId: series + 100,
	})),
);
test('全段階の必要数を残し、未所持のカードを変換対象にしない', () => {
	const levels = new Map([[1, 0]]);
	for (const n of [1, 99, 100, 101, 124, 125, 126]) {
		const result = surplusByRarity(costs, levels, () => n);
		expect([...(result.get(3) ?? [])]).toEqual(
			n <= 100 ? [] : [[101, n - 100]],
		);
	}
});
test('同じレアリティでもカード別に残りの解放分を確保する', () => {
	const levels = new Map([
		[1, 3],
		[2, 4],
		[3, 2],
	]);
	const result = surplusByRarity(costs, levels, (id) => (id === 101 ? 35 : 15));
	expect([...(result.get(3)?.values() ?? [])]).toEqual([10, 15]);
});
