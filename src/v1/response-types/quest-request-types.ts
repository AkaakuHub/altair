export type QuestIdRequest = { quest_id: number };
export type QuestStageIdRequest = { stage_id: number };
export type QuestRecoveryCountRequest = { recovery_count: number };

export type QuestAreaIdRequest = { area_id: number };
export type StandardQuestStageDataRequest = QuestAreaIdRequest &
	QuestStageIdRequest;
export type QuestItemSourceRequest = { items_id: number };

export type QuestLiveSettingRequest = QuestStageIdRequest & {
	quest_live_type: number;
};
export type QuestLiveSettingUpdateRequest = QuestLiveSettingRequest & {
	music_id?: number;
	deck_id?: string;
	is_challenge_mode?: boolean;
	is_rehearsal?: boolean;
	character_voices_id?: number;
	resource_value?: number;
	rental_deck_id?: number;
	friend_card_player_id?: string;
	friend_card_id?: string;
};
export type QuestLiveIdRequest = { quest_live_id: string };
export type QuestLiveStartRequest = QuestLiveIdRequest & {
	init_hand_data?: string;
	is_video_mode?: boolean;
	character_voices_id?: number;
	friend_card_player_id?: string;
	friend_card_id?: string;
};
export type QuestLiveRetireRequest = QuestLiveIdRequest & {
	character_voices_id_list: number[];
};
export type QuestLiveFinishRequest = QuestLiveRetireRequest & {
	score?: number;
	score2?: string;
	play_report?: string;
};
