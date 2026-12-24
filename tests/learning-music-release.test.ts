import { Database } from 'bun:sqlite';
import { expect, test } from 'bun:test';
import { ensureUserLiveState } from '../src/state/user-live-state.ts';
import { setMusicLearningMusic } from '../src/v1/active-master-database/learning-live-response-service.ts';

test('習得後の再送でポイントと育成済みの進捗を変更しない', () => {
	using db = new Database(':memory:');
	db.exec(`
CREATE TABLE master_musics(id INTEGER,sound_id);
INSERT INTO master_musics VALUES(10,100);
CREATE TABLE master_items(id INTEGER,item_type,item_category);
INSERT INTO master_items VALUES(3009000,3,1);
CREATE TABLE master_music_learning_quest_series(id INTEGER,musics_id INTEGER,ex_release_conditions_level);
INSERT INTO master_music_learning_quest_series VALUES(1,10,30);
CREATE TABLE master_music_learning_quest_stages(id INTEGER,quest_rank,quest_level,gain_music_exp,learning_live_series_id);
`);
	const live = ensureUserLiveState({ userLives: [] }, 'p').value;
	live.learningMusicMasteries.push({
		musicId: 10,
		musicExpLevel: 0,
		earnedMusicExp: 0,
		isMastery: false,
	});
	const inventory = {
		playerId: 'p',
		itemCategoryList: [
			{
				itemCategory: 1,
				userItemList: [
					{
						identityFingerprint: { domain: 'item', value: '[3009000,3,1]' },
						userItemId: 'item',
						itemId: 3009000,
						itemNum: 3,
						itemType: 3,
						limitDateTime: null,
						rarity: 1,
						resourceFileName: '',
					},
				],
			},
		],
	};
	const submit = () =>
		setMusicLearningMusic(db, 'release', { music_id: 10 }, live, inventory)
			?.body;
	expect(submit()?.music_point).toBe(2);
	const progress = live.learningMusicMasteries.find((m) => m.isMastery);
	if (!progress) throw Error();
	progress.musicExpLevel = 5;
	progress.earnedMusicExp = 123;
	const before = structuredClone({ live, inventory });
	expect(submit()).toMatchObject({
		music_point: 2,
		music_info: { music_exp_level: 5, earned_music_exp: 123 },
	});
	expect({ live, inventory }).toEqual(before);
});
