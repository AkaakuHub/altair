import type { ChapterSummary } from '@altair/runtime/admin/dto/admin-chapter-schema.ts';
import type { AdminStateResponse } from '@altair/runtime/admin/dto/admin-state-response-schema.ts';
import type { AdminChapterRuntime } from '@altair/runtime/admin/dto/admin-visible-state-schema.ts';
import { Box, Grid } from '@mui/material';
import { Dropdown } from 'link-like-ui/System/Dropdown';
import { FormInputField } from 'link-like-ui/System/Form';
import { useCallback } from 'react';
import type { AdminFormValues } from '../../../form-value.ts';
import { useAdminFormDraft } from '../../../hooks/useAdminFormDraft.ts';
import { useAdminUnsavedChangesContext } from '../../../hooks/useAdminUnsavedChanges.ts';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { AdminFormStatus } from '../../components/AdminFormStatus.tsx';
import { AdminSectionCard } from '../../components/AdminSectionCard.tsx';
import { SaveButton } from '../../components/SaveButton.tsx';

type ChapterRuntimePanelProps = {
	data: AdminStateResponse;
	isSubmitting: boolean;
	submitForm: (
		path: string,
		values: AdminFormValues,
		afterSubmit?: () => void,
	) => Promise<void>;
};

function chapterDraftKey(): string {
	return 'chapter';
}

export function ChapterRuntimePanel({
	data,
	isSubmitting,
	submitForm,
}: ChapterRuntimePanelProps): React.ReactElement {
	const { messages } = useAdminLanguage();
	const { requestAction } = useAdminUnsavedChangesContext();
	const resolveSource = useCallback(
		() => data.state.chapter,
		[data.state.chapter],
	);
	const draft = useAdminFormDraft<AdminChapterRuntime>(
		data.state.chapter,
		resolveSource,
		chapterDraftKey,
	);
	const form = draft.value;
	const setForm = draft.setValue;

	function selectChapter(chapter: ChapterSummary): void {
		requestAction(() =>
			setForm({
				activeChapterId: chapter.chapterId,
				startDate: chapter.startDate,
				endDate: chapter.endDate,
			}),
		);
	}

	return (
		<AdminSectionCard title={messages.serverSettings.chapter}>
			<AdminFormStatus
				conflicted={draft.conflicted}
				onReset={draft.reset}
				disabled={isSubmitting}
			/>
			<Box
				component="form"
				onSubmit={(event) => {
					event.preventDefault();
					void submitForm(
						'/admin/state',
						{
							'chapter.activeChapterId': form.activeChapterId,
							'chapter.startDate': form.startDate,
							'chapter.endDate': form.endDate,
						},
						() => draft.acceptSaved(form),
					);
				}}
			>
				<Grid container spacing={2}>
					<Grid size={{ xs: 12, md: 6 }}>
						<div inert={isSubmitting}>
							<Dropdown
								label={messages.serverSettings.activeChapterId}
								value={String(form.activeChapterId)}
								onValueChange={(value) => {
									const chapter = data.chapterList.find(
										(item) => item.chapterId === Number(value),
									);
									if (chapter) selectChapter(chapter);
								}}
								options={data.chapterList.map((chapter) => ({
									value: String(chapter.chapterId),
									label: `${chapter.chapterId} ${chapter.chapterName} ${chapter.startDate} - ${chapter.endDate}`,
								}))}
							/>
						</div>
					</Grid>
					<Grid size={{ xs: 12, md: 3 }}>
						<FormInputField
							disabled={isSubmitting}
							label={messages.serverSettings.startDate}
							aria-label={messages.serverSettings.startDate}
							requiredText="*"
							value={form.startDate}
							onChange={(event) =>
								setForm({ ...form, startDate: event.target.value })
							}
						/>
					</Grid>
					<Grid size={{ xs: 12, md: 3 }}>
						<FormInputField
							disabled={isSubmitting}
							label={messages.serverSettings.endDate}
							aria-label={messages.serverSettings.endDate}
							requiredText="*"
							value={form.endDate}
							onChange={(event) =>
								setForm({ ...form, endDate: event.target.value })
							}
						/>
					</Grid>
				</Grid>
				<Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
					<SaveButton
						type="submit"
						label={messages.serverSettings.saveChapter}
						loading={isSubmitting}
						disabled={isSubmitting}
					/>
				</Box>
			</Box>
		</AdminSectionCard>
	);
}
