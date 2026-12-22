import type { Database } from 'bun:sqlite';

type ConditionRow = {
	kind: number;
	first: number;
	second: number;
	third: number;
	fourth: number;
};
export type MissionConditions = {
	score: readonly number[];
	comboPercent: readonly number[];
};

export function getMissionConditions(
	database: Database,
	musicId: number,
	difficulty: number,
): MissionConditions {
	const rows = database
		.query<ConditionRow, [number, number]>(
			`SELECT reward.score_reward_type AS kind,
 reward.score_reward_condition_value1 AS first,
 reward.score_reward_condition_value2 AS second,
 reward.score_reward_condition_value3 AS third,
 reward.score_reward_condition_value4 AS fourth
 FROM master_music_scores score
 INNER JOIN master_music_score_rewards reward
 ON reward.score_reward_series_id = score.score_reward_series_id
 WHERE score.id = ? AND reward.score_reward_type IN (0, ?)`,
		)
		.all(musicId, difficulty);
	function thresholds(kind: number) {
		const matches = rows.filter((row) => row.kind === kind);
		const row = matches[0];
		if (matches.length !== 1 || !row)
			throw new Error(`Invalid music mission conditions: ${musicId}/${kind}`);
		return [row.first, row.second, row.third, row.fourth];
	}
	return { score: thresholds(0), comboPercent: thresholds(difficulty) };
}
