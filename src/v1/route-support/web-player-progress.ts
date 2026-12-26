import type { Context } from 'hono';
import {
	getRequestUserChapterState,
	getRequestUserLiveSession,
} from './request-user-state.ts';
import { persistRouteStateIfChanged } from './route-state.ts';
import type { StateRouteContext } from './state-route-context.ts';

export function webPlayerProgress(c: Context, context: StateRouteContext) {
	const chapter = getRequestUserChapterState(c, context);
	if (chapter instanceof Response) return chapter;
	const session = getRequestUserLiveSession(c, context);
	if (session instanceof Response) return session;
	persistRouteStateIfChanged(context, chapter.created || session.created);
	const { user, userLive } = session;
	const { chapterId, currentPoint, categoryPoints, missionProgresses } =
		chapter.value;
	const {
		activeGrandPrixId,
		startDate,
		endDate,
		grandPrixType,
		status,
		dailyPlayableCount,
		stageOverrides,
	} = context.state.grandPrix;
	c.header('Cache-Control', 'private, no-store');
	return c.json({
		playerId: user.playerId,
		playerName: user.playerName,
		playerLevel: user.playerLevel,
		startDate: context.state.chapter.startDate,
		endDate: context.state.chapter.endDate,
		chapter: { chapterId, currentPoint, categoryPoints, missionProgresses },
		grandPrix: {
			activeGrandPrixId,
			startDate,
			endDate,
			grandPrixType,
			status,
			dailyPlayableCount,
			stageOverrides,
		},
		rhythmMusicScores: userLive.rhythmMusicScores.map(
			({
				musicId,
				highScore,
				highScoreAchievementStatus,
				musicMasteryLevel,
				difficultyScores,
			}) => ({
				musicId,
				highScore,
				highScoreAchievementStatus,
				musicMasteryLevel,
				difficultyScores: difficultyScores.map(
					({ difficulty, clear_lamp, technical_score }) => ({
						difficulty,
						clear_lamp,
						technical_score,
					}),
				),
			}),
		),
		questStageProgressList: userLive.questStageProgressList.map(
			({ stageId, highScore }) => ({ stageId, highScore }),
		),
		grandPrixes: userLive.grandPrixes
			.filter((g) => g.grandPrixId === activeGrandPrixId)
			.map(({ grandPrixId, stageProgressList }) => ({
				grandPrixId,
				stageProgressList: stageProgressList.map(
					({ stageId, highScore, dailyBestScore, playCount }) => ({
						stageId,
						highScore,
						dailyBestScore,
						playCount,
					}),
				),
			})),
		rhythmGameGrandPrixes: userLive.rhythmGameGrandPrixes
			.filter((g) => g.grandPrixId === activeGrandPrixId)
			.map(({ grandPrixId, seriesProgressList }) => ({
				grandPrixId,
				seriesProgressList: seriesProgressList.map(
					({ grandPrixRhythmGameSeriesId, currentDailyPoint }) => ({
						grandPrixRhythmGameSeriesId,
						currentDailyPoint,
					}),
				),
			})),
	});
}
