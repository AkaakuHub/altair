import { isDeepStrictEqual } from 'node:util';
import type { ServerState } from '../server-state-schema.ts';
import { UNSET_BIRTHDAY } from '../v1/route-support/user-login-account-state.ts';
import { findGameAccount, saveAccountLink } from './game-account.ts';
import {
	createRegisteredUser,
	findRegisteredUser,
} from './registered-user-state.ts';

const collections = [
	'userHeaders',
	'userStatuses',
	'userTutorials',
	'userInventories',
	'userCards',
	'userDecks',
	'userPresentBoxes',
	'userArchiveCollections',
	'userActivityRecords',
	'archiveGiftPoints',
	'contentReleaseEffects',
	'userFriendCards',
	'userGachas',
	'userShopExchanges',
	'userLives',
	'userChapters',
	'userDailyQuestStates',
	'userBeginnerMissions',
	'userStepUpBeginnerMissions',
	'userMissions',
	'rewardClaims',
	'userSessions',
] as const;

export type ComparisonGroup = {
	source: string;
	members: { playerId: string; password: string }[];
};

function copyRows<T extends { playerId: string }>(
	rows: T[],
	source: string,
	member: string,
) {
	const copies = rows
		.filter((row) => row.playerId === source)
		.map((row) => ({ ...structuredClone(row), playerId: member }));
	for (let i = rows.length - 1; i >= 0; i--)
		if (rows[i]?.playerId === member) rows.splice(i, 1);
	for (const row of copies) rows.push(row);
}

export function prepareComparisonAccounts(
	state: ServerState,
	group: ComparisonGroup,
) {
	const { source, members } = group;
	const owner = findRegisteredUser(state, source);
	if (
		!owner ||
		!members.length ||
		new Set([source, ...members.map((m) => m.playerId)]).size !==
			members.length + 1
	)
		throw Error('invalid comparison group');
	if (new Set(members.map((m) => m.password)).size !== members.length)
		throw Error('shared comparison credentials');
	const next = structuredClone(state);
	for (const { playerId, password } of members) {
		const user = findRegisteredUser(next, playerId);
		const link = findGameAccount(next, playerId);
		if (user || link) {
			if (!user || link?.idToken !== password)
				throw Error('unmanaged comparison account');
			user.playerLevel = owner.playerLevel;
			user.birthday = UNSET_BIRTHDAY;
		} else {
			const created = createRegisteredUser(
				`比較${playerId.slice(-4)}`,
				owner.playerLevel,
				UNSET_BIRTHDAY,
			);
			next.registeredUsers.push({ ...created, playerId });
			saveAccountLink(next, {
				playerId,
				idToken: password,
				platformType: 1,
				provider: 1,
			});
		}
		const push =
			next.userSessions.find((row) => row.playerId === playerId)
				?.pushDeviceToken ?? '';
		for (const key of collections)
			copyRows<{ playerId: string }>(next[key], source, playerId);
		const session = next.userSessions.find((row) => row.playerId === playerId);
		if (session) session.pushDeviceToken = push;
		const live = next.userLives.find((row) => row.playerId === playerId);
		if (live) {
			live.currentQuestLive = null;
			live.currentRhythmGame = null;
			live.currentRhythmGameGrandPrix = null;
			live.currentGradeQuest = null;
		}
	}
	return next;
}

export function comparisonSummary(state: ServerState, group: ComparisonGroup) {
	const { source, members } = group;
	const expected = prepareComparisonAccounts(state, group);
	const drift = collections.filter((key) =>
		members.some(
			({ playerId }) =>
				!isDeepStrictEqual(
					state[key].filter((row) => row.playerId === playerId),
					expected[key].filter((row) => row.playerId === playerId),
				),
		),
	);
	const cards = state.userCards.find((row) => row.playerId === source)
		?.userCardDataList.length;
	const categories = state.userInventories.find(
		(row) => row.playerId === source,
	)?.itemCategoryList.length;
	const decks = state.userLives.find((row) => row.playerId === source)
		?.rhythmGameDecks.length;
	return { accounts: members.length, cards, categories, decks, drift };
}
