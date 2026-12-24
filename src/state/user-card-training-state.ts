import { type JsonObject, readNumber } from './json-state-utils.ts';

export function applyUserCardLimitBreakAvailability(card: JsonObject): void {
	const limitBreakTimes = readNumber(
		card.limit_break_times,
		'user card limit_break_times',
	);
	const maxLimitBreakTimes = readNumber(
		card.max_limit_break_times,
		'user card max_limit_break_times',
	);
	if (limitBreakTimes >= maxLimitBreakTimes) {
		card.is_limit_break = false;
	}
}

export function unlockedSkillLevelCap(
	card: JsonObject,
	skill: Record<string, unknown>,
): number {
	if (skill.skill_type !== 1 && skill.skill_type !== 2)
		return readNumber(skill.max_skill_level, 'user card max_skill_level');
	const times = readNumber(
		card.limit_break_times,
		'user card limit_break_times',
	);
	const attained = readNumber(skill.skill_level, 'user card skill_level');
	return Math.max(attained, 10 + times);
}
