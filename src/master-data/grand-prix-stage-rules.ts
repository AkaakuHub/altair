import rules from './grand-prix-stage-rules.json' with { type: 'json' };
export function grandPrixStageRule(rank: number) {
	const rule = rules.find((row) => row.rank === rank);
	if (!rule) throw new Error(`GrandPrixQuestStages.QuestRank: ${rank}`);
	return rule;
}
export function grandPrixClearStatus(rank: number, highScore: number) {
	return grandPrixStageRule(rank).borders.filter((value) => highScore >= value)
		.length;
}
