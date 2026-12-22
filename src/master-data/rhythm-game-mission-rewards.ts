import type { Database } from 'bun:sqlite';

type Achievement = { before: number; after: number };
type Reward = {
	reward_type: number;
	reward_item_id: number;
	reward_num: number;
};

function newMissionRanks({ before, after }: Achievement) {
	return Array.from(
		{ length: after - before },
		(_, index) => before + index + 1,
	);
}

export function getMissionRewards(
	database: Database,
	musicId: number,
	difficulty: number,
	score: Achievement,
	combo: Achievement,
): Reward[] {
	const ranks = [
		{ kind: 0, progress: score },
		{ kind: difficulty, progress: combo },
	].flatMap(({ kind, progress }) =>
		newMissionRanks(progress).map((rank) => ({ kind, rank })),
	);
	if (!ranks.length) return [];
	const statement = database.query<Reward, [number, number, number]>(
		`SELECT data.reward_type, data.reward_item_id, data.reward_num
 FROM master_music_scores score
 INNER JOIN master_music_score_rewards reward
 ON reward.score_reward_series_id = score.score_reward_series_id
 INNER JOIN master_music_score_reward_datas data ON data.id = CASE ?
 WHEN 1 THEN reward.score_reward_datas_id1
 WHEN 2 THEN reward.score_reward_datas_id2
 WHEN 3 THEN reward.score_reward_datas_id3
 WHEN 4 THEN reward.score_reward_datas_id4 END
 WHERE score.id = ? AND reward.score_reward_type = ?`,
	);
	return ranks.map(({ rank, kind }) => {
		const rows = statement.all(rank, musicId, kind);
		const reward = rows[0];
		if (rows.length !== 1 || !reward)
			throw new Error(`Missing mission reward: ${musicId}/${kind}/${rank}`);
		return reward;
	});
}
