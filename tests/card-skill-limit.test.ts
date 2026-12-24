import { expect, test } from 'bun:test';
import { createCheckSkillLevelUpResponse } from '../src/application/card-growth/card-skill-level-service.ts';
import { updateUserCardSkillLevel } from '../src/state/user-card-progress-mutation.ts';
import { createOfficialUserCardData } from '../src/v1/responses/user-card-response.ts';

test('解放段階を一覧・詳細と強化の選択上限と更新に共用する', () => {
	for (const times of [0, 1, 2, 3, 4]) {
		const skill = {
			skill_type: 2,
			card_skill_series_id: 12,
			skill_level: 1,
			max_skill_level: 14,
		};
		const ability = {
			skill_type: 3,
			card_skill_series_id: 13,
			skill_level: 1,
			max_skill_level: 1,
		};
		const card = {
			card_datas_id: 100,
			d_card_datas_id: 'card',
			limit_break_times: times,
			skill_list: [skill, ability],
		};
		const cards = { playerId: 'p', userCardDataList: [card] };
		const limit = 10 + times;
		expect(createOfficialUserCardData(card).skill_list).toEqual([
			{ ...skill, max_skill_level: limit },
			ability,
		]);
		expect(skill.max_skill_level).toBe(14);
		const checked = createCheckSkillLevelUpResponse(
			{
				getStyleLevelCost: () => undefined,
				getLimitBreakRequirements: () => undefined,
				getEvolutionRequirement: () => undefined,
				getCardTemplate: () => undefined,
				getSkillLevelUpRequirements: (_card, _type, _from, to) => {
					expect(to).toBe(limit);
					return [];
				},
			},
			{ d_card_datas_id: 'card', skill_type: 2 },
			cards,
			{ playerId: 'p', itemCategoryList: [] },
		);
		expect(checked).toMatchObject({ selectable_max_level: limit });
		expect(
			updateUserCardSkillLevel(
				{ userCards: [cards] },
				'p',
				'card',
				2,
				limit + 1,
			),
		).toBe(false);
		expect(
			updateUserCardSkillLevel({ userCards: [cards] }, 'p', 'card', 2, limit),
		).toBe(true);
	}
});
test('過去に強化したスペシャルアピールのLvは保持する', () => {
	const skill = {
		skill_type: 1,
		card_skill_series_id: 11,
		skill_level: 13,
		max_skill_level: 14,
	};
	const card = {
		card_datas_id: 100,
		d_card_datas_id: 'card',
		limit_break_times: 0,
		skill_list: [skill],
	};
	expect(createOfficialUserCardData(card).skill_list).toEqual([
		{ ...skill, max_skill_level: 13 },
	]);
});
