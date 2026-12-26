import { isJsonObject, isRecord, type JsonObject } from './json-state-utils.ts';

export type UserCurrentQuestLiveState = {
	masterReleaseId?: string;
	questLiveId: string;
	questLiveType: number;
	stageId: number;
	musicId: number;
	isChallengeMode: boolean;
	isRehearsal?: boolean;
	deckData: JsonObject;
	characterBonus: JsonObject;
	startTime: string;
	score: number;
	playReport: string;
	gradeResultPending?: true;
	gradeAddSkillIds?: number[];
};

export function isUserCurrentQuestLiveState(
	value: unknown,
): value is UserCurrentQuestLiveState {
	if (!isRecord(value)) return false;
	return (
		(value.masterReleaseId === undefined ||
			typeof value.masterReleaseId === 'string') &&
		typeof value.questLiveId === 'string' &&
		typeof value.questLiveType === 'number' &&
		typeof value.stageId === 'number' &&
		typeof value.musicId === 'number' &&
		typeof value.isChallengeMode === 'boolean' &&
		(value.isRehearsal === undefined ||
			typeof value.isRehearsal === 'boolean') &&
		isJsonObject(value.deckData) &&
		isJsonObject(value.characterBonus) &&
		typeof value.startTime === 'string' &&
		typeof value.score === 'number' &&
		typeof value.playReport === 'string' &&
		(value.gradeAddSkillIds === undefined ||
			(value.questLiveType === 4 &&
				Array.isArray(value.gradeAddSkillIds) &&
				value.gradeAddSkillIds.every(
					(id) => Number.isSafeInteger(id) && id > 0,
				))) &&
		(value.gradeResultPending === undefined ||
			value.gradeResultPending === true)
	);
}
