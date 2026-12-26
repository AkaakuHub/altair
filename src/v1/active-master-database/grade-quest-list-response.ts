import type { Database } from 'bun:sqlite';
import { getGradeQuestSeriesIdentityFingerprint } from '../../master-data/grade-progress-identity.ts';
import { currentUtcIsoDateTime } from '../../master-data/master-time.ts';
import { findCompatibleGradeQuestProgress } from '../../state/user-grade-quest-state.ts';
import type { UserLiveState } from '../../state/user-live-state.ts';
import {
	getGradeQuestRewardRows,
	getGradeQuestSeriesRows,
} from './grade-quest-master.ts';

export function gradeQuestAccess(
	database: Database,
	userLive: Pick<UserLiveState, 'gradeQuestProgressList'>,
) {
	const progress = userLive.gradeQuestProgressList;
	const cleared = new Map<number, number>();
	for (const id of new Set(progress.map((p) => p.seriesId))) {
		const fingerprint = getGradeQuestSeriesIdentityFingerprint(database, id);
		if (!fingerprint) continue;
		const row = findCompatibleGradeQuestProgress(progress, id, fingerprint);
		if (row) cleared.set(id, row.clearStatus);
	}
	function unlocked(type: number, value: number) {
		return type === 0 || (type === 1 && (cleared.get(value) ?? 0) > 0);
	}
	return getGradeQuestSeriesRows(database, currentUtcIsoDateTime()).map(
		(row) => {
			const seasonLocked = !unlocked(row.season_type, row.season_value);
			return {
				seasonId: row.season_id,
				seasonLocked,
				seriesId: row.id,
				locked: seasonLocked || !unlocked(row.series_type, row.series_value),
				clearStatus: cleared.get(row.id) ?? 0,
			};
		},
	);
}
function groupById<T>(rows: readonly T[], id: (row: T) => number) {
	const result = new Map<number, T[]>();
	for (const row of rows) {
		const key = id(row);
		const group = result.get(key);
		if (group) group.push(row);
		else result.set(key, [row]);
	}
	return result;
}
export function getGradeQuestList(database: Database, userLive: UserLiveState) {
	const playing = userLive.currentGradeQuest?.seriesId;
	const seasons = groupById(
		gradeQuestAccess(database, userLive),
		(row) => row.seasonId,
	);
	const rewards = groupById(
		getGradeQuestRewardRows(database),
		(row) => row.grade_quest_series_id,
	);
	return {
		body: {
			quest_season_list: Array.from(seasons, ([id, rows]) => ({
				grade_quest_season_id: id,
				play_status: rows.some((row) => row.seriesId === playing) ? 1 : 0,
				is_lock: rows[0]?.seasonLocked !== false,
				clear_num: rows.filter((row) => row.clearStatus > 0).length,
				quest_series_list: rows.map((row) => ({
					grade_quest_series_id: row.seriesId,
					play_status: row.seriesId === playing ? 1 : 0,
					is_lock: row.locked,
					clear_status: row.clearStatus,
					reward_list: (rewards.get(row.seriesId) ?? []).map((reward) => ({
						grade_quest_rewards_id: reward.id,
						is_received: row.clearStatus > 0,
					})),
				})),
			})),
			point_bonus_list: [] satisfies [],
			is_update_grade_live: false,
		},
		statusCode: 200,
	};
}
