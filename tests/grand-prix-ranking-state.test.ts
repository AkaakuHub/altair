import { describe, expect, test } from 'bun:test';
import {
	assignGrandPrixRanks,
	grandPrixDailyScore,
} from '../src/domain/grand-prix-ranking.ts';
import { grandPrixDailyRankings } from '../src/state/grand-prix-ranking-score.ts';

describe('grand prix ranking state', () => {
	test('同点は同順位とし次順位を参加数まで飛ばす', () => {
		expect(
			assignGrandPrixRanks([
				{ id: 'player-c', point: 100 },
				{ id: 'player-b', point: 200 },
				{ id: 'player-a', point: 200 },
				{ id: 'player-d', point: 50 },
			]),
		).toEqual([
			{ id: 'player-a', point: 200, rank: 1 },
			{ id: 'player-b', point: 200, rank: 1 },
			{ id: 'player-c', point: 100, rank: 3 },
			{ id: 'player-d', point: 50, rank: 4 },
		]);
	});
	test('calculates ranking points from the injected master structure', () => {
		const state = {
			userLives: [
				{
					playerId: 'player',
					grandPrixes: [
						{
							grandPrixId: 10,
							stageProgressList: [
								{
									stageId: 101,
									highScore: 0,
									dailyBestScore: 50,
									playCount: 1,
								},
								{
									stageId: 102,
									highScore: 0,
									dailyBestScore: 80,
									playCount: 1,
								},
								{
									stageId: 201,
									highScore: 0,
									dailyBestScore: 40,
									playCount: 1,
								},
							],
						},
					],
					rhythmGameGrandPrixes: [
						{
							grandPrixId: 10,
							seriesProgressList: [
								{
									grandPrixRhythmGameSeriesId: 301,
									highScore: 0,
									currentDailyPoint: 60,
									playCount: 1,
									deckCardList: [],
								},
								{
									grandPrixRhythmGameSeriesId: 302,
									highScore: 0,
									currentDailyPoint: 70,
									playCount: 1,
									deckCardList: [],
								},
							],
						},
					],
				},
			],
		};

		expect(
			grandPrixDailyRankings(state, 10, {
				identityFingerprint: { domain: 'grand-prix', value: '10' },
				schoolStageSeries: [
					{ stageIds: [101, 102], stageIdentityFingerprints: new Map() },
					{ stageIds: [201], stageIdentityFingerprints: new Map() },
				],
				rhythmGameSeriesIds: [301, 302],
				rhythmGameSeriesIdentityFingerprints: new Map(),
			}).get('player'),
		).toMatchObject({
			score: 3000000,
			school: { point: 120, rank: 1 },
			rhythm: { point: 130, rank: 1 },
		});
	});
});

test('GrandPrixDailyPointsの実順位と割合の各境界を換算する', () => {
	expect(
		[1, 10, 11, 100, 101, 121, 1000, 1001, 30000, 50000, 100000].map(
			(rank) => grandPrixDailyScore(rank, 100000).score,
		),
	).toEqual([
		3000000, 2910000, 2900000, 2455000, 2450000, 2430000, 1551000, 1539900,
		1000000, 500000, 50000,
	]);
});
