import type { AdminUserLive } from '@altair/runtime/admin/dto/admin-visible-state-schema.ts';
import {
	TabList,
	TabPanel,
	TabRoot,
	TabTrigger,
} from 'link-like-ui/System/Tab';

import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { DailyQuestPanel } from './DailyQuestPanel.tsx';
import { DreamLivePanel } from './DreamLivePanel.tsx';
import { GradeLivePanel } from './GradeLivePanel.tsx';
import { GrandPrixPanel } from './GrandPrixPanel.tsx';
import { LearningLivePanel } from './LearningLivePanel.tsx';
import type {
	DailyTicketDraft,
	DreamLiveProgressDraft,
	GradeProgressDraft,
	GrandPrixProgressDraft,
	LearningProgressDraft,
	QuestProgressDraft,
} from './quest-drafts.ts';
import { createQuestProgressDraft } from './quest-drafts.ts';
import { questProgressKey } from './quest-model.ts';
import type { createStandardQuestRowsByArea } from './quest-state-table-model.ts';
import { StandardQuestPanel } from './StandardQuestPanel.tsx';

type QuestStateTablesProps = {
	standardQuestRows: ReturnType<typeof createStandardQuestRowsByArea>;
	questEdits: Record<string, QuestProgressDraft>;
	dreamLiveRows: DreamLiveProgressDraft[];
	learningRows: LearningProgressDraft[];
	gradeRows: GradeProgressDraft[];
	currentGradeQuest: AdminUserLive['currentGradeQuest'];
	grandPrixRows: GrandPrixProgressDraft[];
	dailyTicketForm: DailyTicketDraft;
	standardStar: number;
	isMutationDisabled: boolean;
	onQuestChange: (
		row: QuestProgressDraft,
		patch: Partial<QuestProgressDraft>,
	) => void;
	onDreamLiveChange: (
		row: DreamLiveProgressDraft,
		patch: Partial<DreamLiveProgressDraft>,
	) => void;
	onLearningChange: (
		row: LearningProgressDraft,
		patch: Partial<LearningProgressDraft>,
	) => void;
	onGradeChange: (
		row: GradeProgressDraft,
		patch: Partial<GradeProgressDraft>,
	) => void;
	onGrandPrixChange: (
		row: GrandPrixProgressDraft,
		patch: Partial<GrandPrixProgressDraft>,
	) => void;
	onDailyTicketChange: (patch: Partial<DailyTicketDraft>) => void;
	onQuestSave: (form: QuestProgressDraft) => Promise<void>;
	onDreamLiveSave: (form: DreamLiveProgressDraft) => Promise<void>;
	onLearningSave: (form: LearningProgressDraft) => Promise<void>;
	onGradeSave: (form: GradeProgressDraft) => Promise<void>;
	onGrandPrixSave: (form: GrandPrixProgressDraft) => Promise<void>;
	onDailyTicketSave: () => Promise<void>;
};

export function QuestStateTables({
	standardQuestRows,
	questEdits,
	dreamLiveRows,
	learningRows,
	gradeRows,
	currentGradeQuest,
	grandPrixRows,
	dailyTicketForm,
	standardStar,
	isMutationDisabled,
	onQuestChange,
	onDreamLiveChange,
	onLearningChange,
	onGradeChange,
	onGrandPrixChange,
	onDailyTicketChange,
	onQuestSave,
	onDreamLiveSave,
	onLearningSave,
	onGradeSave,
	onGrandPrixSave,
	onDailyTicketSave,
}: QuestStateTablesProps): React.ReactElement {
	const { messages } = useAdminLanguage();

	const standardQuestRowsByArea = standardQuestRows.map(({ area, rows }) => ({
		area,
		rows: rows.map((row) => ({
			...row,
			progress:
				questEdits[questProgressKey(row.progress)] ??
				createQuestProgressDraft(row.progress),
		})),
	}));
	return (
		<TabRoot defaultValue="standard">
			<TabList style={{ overflowX: 'auto', whiteSpace: 'nowrap' }}>
				<TabTrigger value="standard">{messages.quest.standard}</TabTrigger>
				<TabTrigger value="daily">{messages.quest.daily}</TabTrigger>
				<TabTrigger value="learning">{messages.quest.learning}</TabTrigger>
				<TabTrigger value="dream">{messages.quest.dream}</TabTrigger>
				<TabTrigger value="grade">{messages.pages['grade-live']}</TabTrigger>
				<TabTrigger value="grand-prix">
					{messages.pages['grand-prix']}
				</TabTrigger>
			</TabList>
			<TabPanel value="standard">
				<StandardQuestPanel
					areas={standardQuestRowsByArea}
					standardStar={standardStar}
					isMutationDisabled={isMutationDisabled}
					onQuestChange={onQuestChange}
					onQuestSave={onQuestSave}
				/>
			</TabPanel>
			<TabPanel value="daily">
				<DailyQuestPanel
					form={dailyTicketForm}
					isMutationDisabled={isMutationDisabled}
					onChange={onDailyTicketChange}
					onSave={onDailyTicketSave}
				/>
			</TabPanel>
			<TabPanel value="learning">
				<LearningLivePanel
					rows={learningRows}
					isMutationDisabled={isMutationDisabled}
					onChange={onLearningChange}
					onSave={onLearningSave}
				/>
			</TabPanel>
			<TabPanel value="dream">
				<DreamLivePanel
					rows={dreamLiveRows}
					isMutationDisabled={isMutationDisabled}
					onChange={onDreamLiveChange}
					onSave={onDreamLiveSave}
				/>
			</TabPanel>
			<TabPanel value="grade">
				<GradeLivePanel
					rows={gradeRows}
					currentGradeQuest={currentGradeQuest}
					isMutationDisabled={isMutationDisabled}
					onChange={onGradeChange}
					onSave={onGradeSave}
				/>
			</TabPanel>
			<TabPanel value="grand-prix">
				<GrandPrixPanel
					rows={grandPrixRows}
					isMutationDisabled={isMutationDisabled}
					onChange={onGrandPrixChange}
					onSave={onGrandPrixSave}
				/>
			</TabPanel>
		</TabRoot>
	);
}
