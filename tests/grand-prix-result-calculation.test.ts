import { Database } from 'bun:sqlite';
import { expect, test } from 'bun:test';
import {
	grandPrixPlayBonus,
	grandPrixStageBonuses,
} from '../src/domain/grand-prix-point-calculation.ts';
import { jstGameDate } from '../src/master-data/master-time.ts';
import {
	findGrandPrixStageProgress,
	recordGrandPrixStageResult,
	type UserGrandPrixState,
} from '../src/state/user-grand-prix-state.ts';
import {
	calculateGrandPrixScorePoint,
	createGrandPrixPointBonusListFromDatabase,
} from '../src/v1/active-master-database/grand-prix-point-bonus.ts';
import { grandPrixMainCards } from '../src/v1/active-master-database/grand-prix-result-calculation.ts';

test('歌唱者のメインだけを所持状態と照合し、レアリティと解放回数で倍率を選ぶ', () => {
	using db = new Database(':memory:');
	db.exec(`CREATE TABLE master_card_datas(id INTEGER,characters_id INTEGER,rarity INTEGER,style INTEGER);
 INSERT INTO master_card_datas VALUES (10,1,5,3),(20,2,4,5),(30,3,5,4);
 CREATE TABLE master_grand_prix_point_bonuses(grand_prixes_id INTEGER,target_type INTEGER,target_detail INTEGER,target_num INTEGER,bonus_value INTEGER);
 INSERT INTO master_grand_prix_point_bonuses VALUES (1,1,5,4,14000),(1,1,3,4,12500);`);
	const cards = {
		playerId: 'player-1',
		userCardDataList: [
			{ d_card_datas_id: 'a', card_datas_id: 10, limit_break_times: 4 },
			{ d_card_datas_id: 'b', card_datas_id: 20, limit_break_times: 2 },
			{ d_card_datas_id: 'c', card_datas_id: 30, limit_break_times: 1 },
		],
	};
	const deck = {
		deck_cards_list: [
			{ d_card_datas_id: 'a', side_style1_d_card_datas_id: 'c' },
			{ d_card_datas_id: 'b' },
		],
	};
	const targets = grandPrixMainCards(db, deck, cards, [1, 3]);
	expect(targets).toEqual([{ cardId: 10, limitBreakCount: 4 }]);
	expect(
		createGrandPrixPointBonusListFromDatabase(db, 1, targets).map(
			(x) => x.bonus_value,
		),
	).toEqual([14000]);
});

test('ステージAの6人曲でランク4、全員解放4の当日ベストを再現する', () => {
	const bonuses = grandPrixStageBonuses({
		rank: 4,
		stars: 3,
		singers: 6,
		attempt: 1,
		startTime: '2026-06-03',
		unlimited: true,
	});
	expect(
		calculateGrandPrixScorePoint(9068616262084133n, [
			...Array.from({ length: 6 }, () => ({
				target_type: 1,
				bonus_value: 14000,
			})),
			...bonuses,
		]),
	).toBe(49302439170446);
	expect(bonuses.map((b) => b.bonus_value)).toEqual([13000, 12300, 10000]);
	expect([1, 3, 4, 5, 18, 19, 39].map(grandPrixPlayBonus)).toEqual([
		10000, 10000, 9500, 9200, 5300, 5000, 5000,
	]);
});

test('午前4時に当日Ptと挑戦回数をリセットし、BEST LOVEは整数のまま残す', () => {
	const gp: UserGrandPrixState = { grandPrixId: 1, stageProgressList: [] };
	const before = jstGameDate(new Date('2026-06-05T03:59:59+09:00'));
	const after = jstGameDate(new Date('2026-06-05T04:00:00+09:00'));
	const score = 13367809924960879n;
	recordGrandPrixStageResult(
		gp,
		1,
		Number(score),
		100,
		undefined,
		undefined,
		score.toString(),
		before,
	);
	const same = findGrandPrixStageProgress(gp, 1, undefined, before);
	expect([same.dailyBestScore, same.playCount]).toEqual([100, 1]);
	const next = findGrandPrixStageProgress(gp, 1, undefined, after);
	expect([next.dailyBestScore, next.playCount]).toEqual([0, 0]);
	expect(BigInt(next.highScoreText ?? 0)).toBe(score);
});

test('ランク4の星0〜3個でステージマスターの係数を使う', () => {
	expect(
		[0, 1, 2, 3].map(
			(stars) =>
				grandPrixStageBonuses({
					rank: 4,
					stars,
					singers: 11,
					attempt: 1,
					startTime: '2026-06-03',
					unlimited: true,
				})[0]?.bonus_value,
		),
	).toEqual([12000, 12500, 12750, 13000]);
});
