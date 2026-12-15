import { MAX_ADMIN_ITEM_QUANTITY } from '@altair/runtime/admin/domain/admin-limits.ts';
import type { AdminUserStepUpBeginnerMission } from '@altair/runtime/admin/dto/admin-visible-state-schema.ts';
import { Grid } from '@mui/material';
import { useAdminUnsavedChangesContext } from '../../../hooks/useAdminUnsavedChanges.ts';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { AdminDropdown } from '../../components/AdminDropdown.tsx';
import { AdminToggle } from '../../components/AdminToggle.tsx';
import { NumericInput } from '../../components/NumericInput.tsx';
import { SaveButton } from '../../components/SaveButton.tsx';
import {
	MissionEditorCard,
	type MissionEditorProps,
} from './MissionEditorCard.tsx';
import {
	createStepUpBeginnerMissionForm,
	type StepUpBeginnerMissionForm,
} from './mission-model.ts';

export function StepUpBeginnerMissionEditor({
	activeMission,
	catalog,
	form,
	disabled,
	isSaveDisabled,
	isSubmitting,
	onChange,
	onSave,
}: MissionEditorProps<StepUpBeginnerMissionForm> & {
	activeMission: AdminUserStepUpBeginnerMission | undefined;
	catalog: Array<{ missionId: number }>;
}): React.ReactElement {
	const { messages } = useAdminLanguage();
	const { requestAction } = useAdminUnsavedChangesContext();
	return (
		<MissionEditorCard onSave={onSave} title={messages.missions.stepUpBeginner}>
			<Grid size={{ xs: 12, md: 4 }}>
				<AdminDropdown
					label={messages.missions.missionId}
					value={String(form.missionId)}
					disabled={disabled}
					onValueChange={(selectedValue) => {
						const missionId = Number(selectedValue);
						requestAction(() =>
							onChange(
								createStepUpBeginnerMissionForm(activeMission, missionId),
							),
						);
					}}
					options={catalog.map((mission) => ({
						value: String(mission.missionId),
						label: `${mission.missionId}`,
					}))}
				/>
			</Grid>
			<Grid size={{ xs: 12, md: 3 }}>
				<NumericInput
					label={messages.missions.achievedCount}
					value={form.achievedNum}
					disabled={disabled}
					min={0}
					max={MAX_ADMIN_ITEM_QUANTITY}
					step={1}
					onValueChange={(achievedNum) => onChange({ ...form, achievedNum })}
				/>
			</Grid>
			<Grid size={{ xs: 12, md: 2 }}>
				<AdminToggle
					showLabel
					label={messages.missions.completed}
					pressed={form.isAchieved}
					disabled={disabled}
					onPressedChange={(pressed) =>
						onChange({ ...form, isAchieved: pressed })
					}
				/>
			</Grid>
			<Grid size={{ xs: 12, md: 2 }}>
				<AdminToggle
					showLabel
					label={messages.received}
					pressed={form.isReceived}
					disabled={disabled}
					onPressedChange={(pressed) =>
						onChange({ ...form, isReceived: pressed })
					}
				/>
			</Grid>
			<Grid size={{ xs: 12, md: 3 }}>
				<SaveButton
					fullWidth
					disabled={isSaveDisabled || Number(form.missionId) <= 0}
					type="submit"
					loading={isSubmitting}
				/>
			</Grid>
		</MissionEditorCard>
	);
}
