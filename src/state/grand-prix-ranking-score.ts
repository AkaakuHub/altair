import {
	assignGrandPrixRanks,
	grandPrixDailyScore,
} from '../domain/grand-prix-ranking.ts';
import type { GrandPrixRankingMaster } from './grand-prix-ranking-definition.ts';
import { findRhythmGameGrandPrixSeriesProgress } from './rhythm-game-grand-prix-series-progress.ts';
import { findGrandPrixStageProgress } from './user-grand-prix-state.ts';
import type { UserLiveState } from './user-live-state.ts';

type GrandPrixRankingProgressState = {
	userLives: Array<
		Pick<UserLiveState, 'playerId' | 'grandPrixes' | 'rhythmGameGrandPrixes'>
	>;
};

type Live = GrandPrixRankingProgressState['userLives'][number];
type Ranking = ReturnType<typeof grandPrixDailyScore> & { point: number };
type Daily = {
	score: number;
	contentsType: 1 | 2;
	school?: Ranking;
	rhythm?: Ranking;
};
export function grandPrixDailyRankings(
	state: GrandPrixRankingProgressState,
	grandPrixId: number,
	master: GrandPrixRankingMaster,
) {
	const result = new Map<string, Daily>();
	for (const mode of ['school', 'rhythm'] as const) {
		const calculate =
			mode === 'school'
				? calculateSchoolStageGrandPrixPoint
				: calculateRhythmGameGrandPrixPoint;
		const ranks = assignGrandPrixRanks(
			state.userLives
				.map((live) => ({
					id: live.playerId,
					point: calculate(live, grandPrixId, master),
				}))
				.filter((row) => row.point > 0),
		);
		for (const row of ranks) {
			const value = grandPrixDailyScore(row.rank, ranks.length);
			const daily: Daily = result.get(row.id) ?? { score: 0, contentsType: 1 };
			daily[mode] = { ...value, point: row.point };
			if (value.score > daily.score) {
				daily.score = value.score;
				daily.contentsType = mode === 'school' ? 1 : 2;
			}
			result.set(row.id, daily);
		}
	}
	return result;
}

function calculateSchoolStageGrandPrixPoint(
	live: Live,
	grandPrixId: number,
	master: GrandPrixRankingMaster,
): number {
	const grandPrix = live.grandPrixes.find(
		(current) => current.grandPrixId === grandPrixId,
	);
	if (grandPrix === undefined) return 0;
	return master.schoolStageSeries.reduce((total, series) => {
		const seriesPoint = series.stageIds.reduce((max, stageId) => {
			const progress = findGrandPrixStageProgress(
				grandPrix,
				stageId,
				series.stageIdentityFingerprints.get(stageId),
			);
			return Math.max(max, progress.dailyBestScore);
		}, 0);
		return total + seriesPoint;
	}, 0);
}

function calculateRhythmGameGrandPrixPoint(
	live: Live,
	grandPrixId: number,
	master: GrandPrixRankingMaster,
): number {
	const grandPrix = live.rhythmGameGrandPrixes.find(
		(current) => current.grandPrixId === grandPrixId,
	);
	if (grandPrix === undefined) return 0;
	return master.rhythmGameSeriesIds.reduce((total, seriesId) => {
		const progress = findRhythmGameGrandPrixSeriesProgress(
			grandPrix,
			seriesId,
			master.rhythmGameSeriesIdentityFingerprints.get(seriesId),
		);
		return total + progress.currentDailyPoint;
	}, 0);
}
