import type { Database } from 'bun:sqlite';
import { applyGrandPrixResultProgress } from '../../application/grand-prix-result-progress.ts';
import {
	grandPrixPlayBonus,
	grandPrixStageBonuses,
} from '../../domain/grand-prix-point-calculation.ts';
import { grandPrixClearStatus } from '../../master-data/grand-prix-stage-rules.ts';
import { musicSingerIds } from '../../master-data/music-singers.ts';
import { getGrandPrixQuestStageIdentityFingerprint } from '../../master-data/quest-stage-identity.ts';
import type { GrandPrixRuntimeState } from '../../server-state-schema.ts';
import { isGrandPrixPlayable } from '../../state/grand-prix-runtime-status.ts';
import { isJsonObject } from '../../state/json-state-utils.ts';
import type { UserCardCollectionState } from '../../state/user-card-aggregate-state.ts';
import type { UserCurrentQuestLiveState } from '../../state/user-current-quest-live-state.ts';
import {
	findGrandPrixStageProgress,
	type UserGrandPrixState,
} from '../../state/user-grand-prix-state.ts';
import {
	calculateGrandPrixScorePoint,
	createGrandPrixPointBonusListFromDatabase,
} from './grand-prix-point-bonus.ts';
import { grandPrixMainCards } from './grand-prix-result-calculation.ts';
import {
	findGrandPrixStageMusicId,
	findGrandPrixStageRank,
	getGrandPrixQuestStageIds,
	grandPrixScoreRule,
} from './grand-prix-result-master-query.ts';

export function getGrandPrixResult(
	database: Database,
	grandPrix: UserGrandPrixState,
	currentQuestLive: UserCurrentQuestLiveState,
	cards: UserCardCollectionState | undefined,
) {
	const stageId = currentQuestLive.stageId;
	const score = currentQuestLive.score;
	const identityFingerprint = getGrandPrixQuestStageIdentityFingerprint(
		database,
		stageId,
	);
	const rule = grandPrixScoreRule(database, stageId);
	const series = getGrandPrixQuestStageIds(
		database,
		rule.grand_prix_series_id,
	).map((id) => findGrandPrixStageProgress(grandPrix, id));
	const singers = musicSingerIds(currentQuestLive.musicId);
	const targets = grandPrixMainCards(
		database,
		currentQuestLive.deckData,
		cards,
		singers,
	);
	const pointBonusList = [
		...createGrandPrixPointBonusListFromDatabase(
			database,
			grandPrix.grandPrixId,
			targets,
		),
		...grandPrixStageBonuses({
			rank: rule.quest_rank,
			stars: grandPrixClearStatus(rule.quest_rank, score),
			singers: singers.length,
			attempt: currentQuestLive.isRehearsal
				? 1
				: series.reduce((n, s) => n + s.playCount, 1),
			startTime: rule.start_time,
			unlimited: rule.play_limit_count === 0,
		}),
	];
	const scoreValue =
		currentQuestLive.score2 === undefined
			? score
			: BigInt(currentQuestLive.score2);
	const dailyScore = calculateGrandPrixScorePoint(scoreValue, pointBonusList);
	const resultLove = loveJson(scoreValue);
	const progressBefore = applyGrandPrixResultProgress({
		grandPrix,
		stageId,
		score,
		dailyScore,
		...(currentQuestLive.score2 === undefined
			? {}
			: { scoreText: currentQuestLive.score2 }),
		isRehearsal: currentQuestLive.isRehearsal === true,
		...(identityFingerprint === undefined ? {} : { identityFingerprint }),
		...(currentQuestLive.masterReleaseId === undefined
			? {}
			: { sourceMasterReleaseId: currentQuestLive.masterReleaseId }),
	});
	const previousLove = BigInt(
		progressBefore.highScoreText ?? progressBefore.highScore,
	);
	return {
		body: {
			quest_live_type: 6,
			stage_id: stageId,
			quest_result: true,
			result_love: resultLove,
			best_love:
				scoreValue >= previousLove ? resultLove : loveJson(previousLove),
			before_best_love: loveJson(previousLove),
			add_style_point: 0,
			is_challenge_mode: false,
			music_id: currentQuestLive.musicId,
			reward_list: [] satisfies [],
			play_report: currentQuestLive.playReport,
			mastary_level_before: currentQuestLive.isRehearsal === true ? 0 : 1,
			mastary_level_after: currentQuestLive.isRehearsal === true ? 0 : 1,
			mastary_level_experience: 0,
			mastary_level_total_experience_before: 0,
			first_clear_flag: false,
			first_complete_clear_flag: false,
			is_limit_over_style_point: false,
			daily_score: dailyScore,
			before_high_score: Math.max(0, ...series.map((p) => p.dailyBestScore)),
			is_rehearsal: currentQuestLive.isRehearsal ?? false,
			is_guarantee: false,
			point_bonus_list: pointBonusList,
		},
		statusCode: 200,
	};
}

export function grandPrixQuestSummary(
	database: Database,
	questId: number,
	grandPrix: UserGrandPrixState,
	runtime: GrandPrixRuntimeState,
) {
	const playable = isGrandPrixPlayable(runtime);
	const stageIds = getGrandPrixQuestStageIds(database, questId);
	const progressList = stageIds.map((stageId) =>
		findGrandPrixStageProgress(grandPrix, stageId),
	);
	const best = progressList.reduce<(typeof progressList)[number] | undefined>(
		(current, row) =>
			!current ||
			BigInt(row.highScoreText ?? row.highScore) >
				BigInt(current.highScoreText ?? current.highScore)
				? row
				: current,
		undefined,
	);
	const highScore = BigInt(best?.highScoreText ?? best?.highScore ?? 0);
	const dailyBest = [...progressList]
		.sort((left, right) => right.dailyBestScore - left.dailyBestScore)
		.find((progress) => progress.dailyBestScore > 0);
	const playCount = progressList.reduce((n, s) => n + s.playCount, 0);
	const dailyStageId = dailyBest?.stageId ?? 0;
	const dailyRank =
		dailyStageId > 0 ? findGrandPrixStageRank(database, dailyStageId) : 0;
	const highScoreStageId = highScore > 0n ? best?.stageId : undefined;
	const highScoreRank =
		highScoreStageId === undefined
			? 0
			: findGrandPrixStageRank(database, highScoreStageId);
	return {
		quest_id: questId,
		daily_stage_id: dailyStageId,
		daily_point: dailyBest?.dailyBestScore ?? 0,
		daily_music_id:
			dailyStageId > 0 ? findGrandPrixStageMusicId(database, dailyStageId) : 0,
		daily_rank: dailyRank,
		high_score: highScore,
		high_score_rank: highScoreRank,
		is_lock: !playable,
		playable_count: playable ? runtime.dailyPlayableCount : 0,
		play_count: playCount,
		play_count_bonus_value: grandPrixPlayBonus(playCount + 1),
	};
}

export function grandPrixQuestPlayCount(
	database: Database,
	grandPrix: UserGrandPrixState,
	questId: number,
): number {
	return getGrandPrixQuestStageIds(database, questId).reduce(
		(sum, stageId) =>
			sum + findGrandPrixStageProgress(grandPrix, stageId).playCount,
		0,
	);
}

export function loveJson(value: number | bigint) {
	if (typeof value === 'number' || value <= BigInt(Number.MAX_SAFE_INTEGER))
		return Number(value);
	if (!('rawJSON' in JSON) || typeof JSON.rawJSON !== 'function')
		throw new Error('JSON.rawJSON');
	const token: unknown = JSON.rawJSON(value.toString());
	if (!isJsonObject(token)) throw new Error('Invalid LOVE');
	return token;
}
