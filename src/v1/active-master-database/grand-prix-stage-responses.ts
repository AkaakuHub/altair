import type { Database } from 'bun:sqlite';
import { grandPrixPlayBonus } from '../../domain/grand-prix-point-calculation.ts';
import {
	getGrandPrixQuestSeriesRows,
	getGrandPrixQuestStageRows,
} from '../../master-data/grand-prix-master-queries.ts';
import { getGrandPrixRankingMasterFromDatabase } from '../../master-data/grand-prix-ranking-master.ts';
import {
	grandPrixClearStatus,
	grandPrixStageRule,
} from '../../master-data/grand-prix-stage-rules.ts';
import type {
	GrandPrixRuntimeState,
	RegisteredUserState,
	ServerState,
} from '../../server-state-schema.ts';

import { grandPrixDailyRankings } from '../../state/grand-prix-ranking-score.ts';
import { isGrandPrixPlayable } from '../../state/grand-prix-runtime-status.ts';
import {
	findGrandPrixStageProgress,
	type UserGrandPrixState,
} from '../../state/user-grand-prix-state.ts';

import {
	grandPrixQuestPlayCount,
	grandPrixQuestSummary,
	loveJson,
} from './grand-prix-result-responses.ts';
import { numberField, numberValue } from './json-utils.ts';
import { musicListWithScoreFromDatabase } from './music-list-data.ts';

type GrandPrixStageSelectSource = Pick<ServerState, 'userLives'>;

export function getGrandPrixStageSelect(
	database: Database,
	grandPrix: UserGrandPrixState,
	runtime: GrandPrixRuntimeState,

	user: RegisteredUserState,
	state: GrandPrixStageSelectSource,
) {
	const series = getGrandPrixQuestSeriesRows(database, grandPrix.grandPrixId);
	const stages = series.map((row) =>
		grandPrixQuestSummary(database, row.id, grandPrix, runtime),
	);
	const dailyTotalPoint = stages.reduce(
		(sum, value) => sum + numberValue(value.daily_point),
		0,
	);
	const bestPoint = stages.reduce((total, row) => total + row.high_score, 0n);
	const rankingScoreSource = grandPrixDailyRankings(
		state,
		grandPrix.grandPrixId,
		getGrandPrixRankingMasterFromDatabase(database, grandPrix.grandPrixId),
	).get(user.playerId);
	return {
		body: {
			daily_total_point: dailyTotalPoint,
			best_point: loveJson(bestPoint),
			stages: stages.map((row) => ({
				...row,
				high_score: loveJson(row.high_score),
			})),
			stage_ranking_info_list: [
				{
					quest_id: 0,
					rank_display_type: rankingScoreSource?.school?.displayType ?? 1,
					rank: rankingScoreSource?.school?.rank ?? 0,
					point: dailyTotalPoint,
				},
			],
			predicated_ranking_score_info: {
				ranking_score: rankingScoreSource?.score ?? 0,
				contents_type: rankingScoreSource?.contentsType ?? 1,
			},
		},
		statusCode: 200,
	};
}

function stageAccess(
	database: Database,
	questId: number,
	grandPrix: UserGrandPrixState,
	runtime: GrandPrixRuntimeState,
) {
	const rows = getGrandPrixQuestStageRows(database, questId);
	const scores = new Map(
		rows.map((row) => [
			row.quest_rank,
			grandPrixClearStatus(
				row.quest_rank,
				findGrandPrixStageProgress(grandPrix, row.id).highScore,
			),
		]),
	);
	return rows.map((row) => {
		const requires = grandPrixStageRule(row.quest_rank).requires;
		const locked =
			!isGrandPrixPlayable(runtime) ||
			grandPrix.grandPrixId !== runtime.activeGrandPrixId ||
			(requires !== null && !scores.get(requires));
		return {
			stage_id: row.id,
			clear_status: scores.get(row.quest_rank) ?? 0,
			is_lock: locked,
			playable_count: locked ? 0 : runtime.dailyPlayableCount,
		};
	});
}

export function canEnterGrandPrixStage(
	database: Database,
	stageId: number,
	grandPrix: UserGrandPrixState,
	runtime: GrandPrixRuntimeState,
) {
	const row = database
		.query<{ grand_prix_series_id: number }, [number, number]>(
			'SELECT st.grand_prix_series_id FROM master_grand_prix_quest_stages st JOIN master_grand_prix_quest_series s ON st.grand_prix_series_id=s.id WHERE st.id=? AND s.grand_prixes_id=?',
		)
		.get(stageId, runtime.activeGrandPrixId);
	if (!row) return false;
	return stageAccess(
		database,
		row.grand_prix_series_id,
		grandPrix,
		runtime,
	).some(
		(stage) =>
			stage.stage_id === stageId && !stage.is_lock && stage.playable_count > 0,
	);
}

export function getGrandPrixStageList(
	database: Database,
	body: unknown,
	grandPrix: UserGrandPrixState,
	runtime: GrandPrixRuntimeState,
) {
	const questId = numberField(body, 'quest_id');
	const rows = stageAccess(database, questId, grandPrix, runtime);
	const questPlayCount = rows.reduce(
		(sum, row) =>
			sum + findGrandPrixStageProgress(grandPrix, row.stage_id).playCount,
		0,
	);
	return {
		body: {
			stage_list: rows.map((row) => ({
				...row,
				play_count: questPlayCount,
				play_count_bonus_value: grandPrixPlayBonus(questPlayCount + 1),
			})),
		},
		statusCode: 200,
	};
}

export function getGrandPrixStageData(
	database: Database,
	body: unknown,
	grandPrix: UserGrandPrixState,
	runtime: GrandPrixRuntimeState,
) {
	const stageId = numberField(body, 'stage_id');
	const stage = database
		.query(
			'SELECT grand_prix_series_id, name, order_id, quest_musics_type, quest_musics_detail FROM master_grand_prix_quest_stages WHERE id = ?',
		)
		.get(stageId) as {
		grand_prix_series_id: number;
		name: string;
		order_id: number;
		quest_musics_type: number;
		quest_musics_detail: number;
	} | null;
	const questPlayCount =
		stage === null
			? 0
			: grandPrixQuestPlayCount(
					database,
					grandPrix,
					stage.grand_prix_series_id,
				);
	const access =
		stage &&
		stageAccess(database, stage.grand_prix_series_id, grandPrix, runtime).find(
			(row) => row.stage_id === stageId,
		);
	const stageMusic =
		stage === null ? null : grandPrixStageMusic(runtime, stageId, stage);
	return {
		body: {
			stage_name: stage?.name ?? '',
			clear_status: access?.clear_status ?? 0,
			stage_reward_list: [] satisfies [],
			playable_count: access?.playable_count ?? 0,
			play_count: questPlayCount,
			play_count_bonus_value: grandPrixPlayBonus(questPlayCount + 1),
			skip_guarantee_point: 0,
			music_list:
				stageMusic?.questMusicsType === 2 && stageMusic.questMusicsDetail > 0
					? [{ m_musics_id: stageMusic.questMusicsDetail, is_enable: true }]
					: musicListWithScoreFromDatabase(database),
			is_today_playable:
				!!access && !access.is_lock && access.playable_count > 0,
		},
		statusCode: 200,
	};
}

function grandPrixStageMusic(
	runtime: GrandPrixRuntimeState,
	stageId: number,
	stage: { quest_musics_type: number; quest_musics_detail: number },
): { questMusicsType: number; questMusicsDetail: number } {
	const override = grandPrixStageOverride(runtime, stageId);
	if (override !== undefined) {
		return {
			questMusicsType: override.questMusicsType,
			questMusicsDetail: override.questMusicsDetail,
		};
	}
	return {
		questMusicsType: stage.quest_musics_type,
		questMusicsDetail: stage.quest_musics_detail,
	};
}

function grandPrixStageOverride(
	runtime: GrandPrixRuntimeState,
	stageId: number,
): GrandPrixRuntimeState['stageOverrides'][number] | undefined {
	return runtime.stageOverrides.find(
		(override) => override.stageId === stageId,
	);
}
