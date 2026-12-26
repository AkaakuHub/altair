export type GradeQuestStartRequest = { grade_quest_series_id: number };
export type GradeQuestSquareRequest = { grade_quest_square_id: number };
export type GradeQuestAddSkillRequest = GradeQuestSquareRequest & {
	grade_add_skills_id: number;
};
export type MusicLearningMusicRequest = { music_id: number };
export type GrandPrixScopeRequest = { grand_prix_id: number };
export type GrandPrixRankingRequest = {
	grand_prix_id: number;
	ranking_type: number;
	get_rank_type: number;
	target_rank: number;
};
