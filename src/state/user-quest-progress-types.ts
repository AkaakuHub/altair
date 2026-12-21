import type { EntityIdentityFingerprint } from './entity-provenance.ts';

import type { UserDeckDataState } from './user-deck-definition.ts';
export type UserQuestStageProgressState = {
	questLiveType: number;
	stageId: number;
	highScore: number;
	bestLoveMusicId?: number;
	bestLoveDeck?: UserDeckDataState;
	playCount: number;
	sourceMasterReleaseId?: string;
	identityFingerprint?: EntityIdentityFingerprint;
};

export type UserDreamLiveProgressState = {
	stageId: number;
	clearTimes: number;
	isGetCard: boolean;
	limitBreakTimes: number;
	sourceMasterReleaseId?: string;
	identityFingerprint?: EntityIdentityFingerprint;
};

export type UserQuestProgressStateOwner = {
	questStageProgressList: UserQuestStageProgressState[];
	dreamLiveProgressList: UserDreamLiveProgressState[];
};
