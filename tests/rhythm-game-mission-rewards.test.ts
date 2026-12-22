import { Database } from 'bun:sqlite';
import { expect, test } from 'bun:test';
import { getMissionRewards } from '../src/master-data/rhythm-game-mission-rewards.ts';

test('crossing multiple thresholds awards only new ranks for the played chart once', () => {
	const db = new Database(':memory:');
	try {
		db.exec(`CREATE TABLE master_music_scores(id INTEGER, score_reward_series_id INTEGER);
 CREATE TABLE master_music_score_rewards(score_reward_series_id INTEGER,score_reward_type INTEGER,score_reward_datas_id1 INTEGER,score_reward_datas_id2 INTEGER,score_reward_datas_id3 INTEGER,score_reward_datas_id4 INTEGER);
 CREATE TABLE master_music_score_reward_datas(id INTEGER,reward_type INTEGER,reward_item_id INTEGER,reward_num INTEGER);
 INSERT INTO master_music_scores VALUES(12,2);
 INSERT INTO master_music_score_rewards VALUES (2,0,1,2,3,4),(2,1,1,2,3,4),(2,3,5,6,7,8),(1,3,1,2,3,4);
 INSERT INTO master_music_score_reward_datas VALUES(2,3,101,1),(3,1,102,2),(5,3,103,3);`);
		const first = getMissionRewards(
			db,
			12,
			3,
			{ before: 1, after: 3 },
			{ before: 0, after: 1 },
		);
		expect(first).toEqual([
			{ reward_type: 3, reward_item_id: 101, reward_num: 1 },
			{ reward_type: 1, reward_item_id: 102, reward_num: 2 },
			{ reward_type: 3, reward_item_id: 103, reward_num: 3 },
		]);
		expect(
			getMissionRewards(
				db,
				12,
				3,
				{ before: 3, after: 3 },
				{ before: 1, after: 1 },
			),
		).toEqual([]);
		expect(() =>
			getMissionRewards(
				db,
				12,
				3,
				{ before: 3, after: 4 },
				{ before: 1, after: 1 },
			),
		).toThrow();
	} finally {
		db.close();
	}
});
