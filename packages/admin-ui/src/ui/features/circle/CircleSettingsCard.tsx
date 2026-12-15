import type {
	AdminCircle,
	AdminRegisteredUser,
} from '@altair/runtime/admin/dto/admin-visible-state-schema.ts';
import DeleteIcon from '@mui/icons-material/Delete';
import { Box, Grid, Stack } from '@mui/material';
import { Button } from 'link-like-ui/System/Button';
import {
	FormInputPrimitive,
	FormTextareaPrimitive,
} from 'link-like-ui/System/Form';
import { useCallback } from 'react';
import { useAdminFormDraft } from '../../../hooks/useAdminFormDraft.ts';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { AdminField } from '../../components/AdminField.tsx';
import { AdminFormStatus } from '../../components/AdminFormStatus.tsx';
import { AdminSectionCard } from '../../components/AdminSectionCard.tsx';
import { NumericInput } from '../../components/NumericInput.tsx';
import { SaveButton } from '../../components/SaveButton.tsx';
import { UserSelect } from './CircleSelectFields.tsx';
import type { CircleSubmitForm } from './circle-component-props.ts';
import {
	type CircleForm,
	circleFormValues,
	createCircleForm,
} from './circle-model.ts';

function circleDraftKey(): string {
	return 'circle';
}

export function CircleSettingsCard({
	circle,
	users,
	selectedPlayerId,
	isSubmitting,
	submitForm,
}: {
	circle: AdminCircle | null | undefined;
	users: AdminRegisteredUser[];
	selectedPlayerId: string;
	isSubmitting: boolean;
	submitForm: CircleSubmitForm;
}): React.ReactElement {
	const { messages } = useAdminLanguage();
	const resolveSource = useCallback(
		(current: CircleForm) =>
			createCircleForm(circle, current.leaderPlayerId || selectedPlayerId),
		[circle, selectedPlayerId],
	);
	const draft = useAdminFormDraft(
		createCircleForm(circle, selectedPlayerId),
		resolveSource,
		circleDraftKey,
	);
	const form = draft.value;
	const setForm = draft.setValue;

	return (
		<AdminSectionCard title={messages.circle.settings}>
			<AdminFormStatus
				conflicted={draft.conflicted}
				onReset={draft.reset}
				disabled={isSubmitting}
			/>
			<Box
				component="form"
				onSubmit={(event) => {
					event.preventDefault();
					void submitForm('/admin/circle', circleFormValues(form), () =>
						draft.acceptSaved(form),
					);
				}}
			>
				<Grid container spacing={2}>
					<Grid size={{ xs: 12, md: 3 }}>
						<UserSelect
							label={messages.circle.leader}
							disabled={isSubmitting}
							users={users}
							value={form.leaderPlayerId}
							onChange={(leaderPlayerId) =>
								setForm({ ...form, leaderPlayerId })
							}
						/>
					</Grid>
					<Grid size={{ xs: 12, md: 3 }}>
						<AdminField label={messages.circle.searchGuildKey}>
							<FormInputPrimitive
								disabled={isSubmitting}
								value={form.searchGuildKey}
								onChange={(event) =>
									setForm({ ...form, searchGuildKey: event.target.value })
								}
							/>
						</AdminField>
					</Grid>
					<Grid size={{ xs: 12, md: 3 }}>
						<AdminField label={messages.circle.circleName}>
							<FormInputPrimitive
								required
								disabled={isSubmitting}
								value={form.guildName}
								onChange={(event) =>
									setForm({ ...form, guildName: event.target.value })
								}
							/>
						</AdminField>
					</Grid>
					<Grid size={{ xs: 12, md: 3 }}>
						<NumericInput
							label={messages.circle.actionPolicy}
							value={form.guildPolicyAction}
							min={0}
							max={9}
							step={1}
							disabled={isSubmitting}
							onValueChange={(guildPolicyAction) =>
								setForm({ ...form, guildPolicyAction })
							}
						/>
					</Grid>
					<Grid size={{ xs: 12, md: 3 }}>
						<NumericInput
							label={messages.circle.recruitingPolicy}
							value={form.guildPolicyRecruiting}
							min={0}
							max={9}
							step={1}
							disabled={isSubmitting}
							onValueChange={(guildPolicyRecruiting) =>
								setForm({ ...form, guildPolicyRecruiting })
							}
						/>
					</Grid>
					<Grid size={{ xs: 12 }}>
						<AdminField label={messages.circle.description}>
							<FormTextareaPrimitive
								required
								disabled={isSubmitting}
								value={form.guildComment}
								onChange={(event) =>
									setForm({ ...form, guildComment: event.target.value })
								}
								rows={2}
							/>
						</AdminField>
					</Grid>
					<Grid size={{ xs: 12 }}>
						<AdminField label={messages.circle.iconPartsInfo}>
							<FormTextareaPrimitive
								disabled={isSubmitting}
								value={form.guildIconPartsInfo}
								onChange={(event) =>
									setForm({ ...form, guildIconPartsInfo: event.target.value })
								}
								rows={2}
							/>
						</AdminField>
					</Grid>
				</Grid>
				<Stack
					direction={{ xs: 'column-reverse', sm: 'row' }}
					spacing={1}
					sx={{ justifyContent: 'flex-end', mt: 2 }}
				>
					<Button
						disabled={isSubmitting || !circle}
						onClick={() =>
							void submitForm('/admin/circle/delete', {}, () =>
								draft.acceptSaved(createCircleForm(null, selectedPlayerId)),
							)
						}
						variant="secondary"
						style={{ color: '#b93458' }}
					>
						<DeleteIcon />
						{messages.remove}
					</Button>
					<SaveButton
						type="submit"
						label={
							circle ? messages.circle.saveCircle : messages.circle.createCircle
						}
						loading={isSubmitting}
						disabled={isSubmitting || form.leaderPlayerId.length === 0}
					/>
				</Stack>
			</Box>
		</AdminSectionCard>
	);
}
