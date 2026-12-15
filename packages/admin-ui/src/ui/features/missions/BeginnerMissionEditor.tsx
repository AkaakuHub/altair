import { MAX_ADMIN_ITEM_QUANTITY } from '@altair/runtime/admin/domain/admin-limits.ts';
import type { BeginnerMissionEntry } from '@altair/runtime/admin/dto/admin-seed-schema.ts';
import type { AdminUserBeginnerMission } from '@altair/runtime/admin/dto/admin-visible-state-schema.ts';
import { Grid } from '@mui/material';
import { useAdminUnsavedChangesContext } from '../../../hooks/useAdminUnsavedChanges.ts';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { AdminDropdown } from '../../components/AdminDropdown.tsx';
import { NumericInput } from '../../components/NumericInput.tsx';
import { SaveButton } from '../../components/SaveButton.tsx';
import {
	MissionEditorCard,
	type MissionEditorProps,
} from './MissionEditorCard.tsx';
import {
	type BeginnerMissionForm,
	createBeginnerMissionForm,
	readBeginnerMissionStatus,
} from './mission-model.ts';

export function BeginnerMissionEditor({
	activeMission,
	catalog,
	form,
	disabled,
	isSaveDisabled,
	isSubmitting,
	onChange,
	onSave,
}: MissionEditorProps<BeginnerMissionForm> & {
	activeMission: AdminUserBeginnerMission | undefined;
	catalog: BeginnerMissionEntry[];
}): React.ReactElement {
	const { messages } = useAdminLanguage();
	const { requestAction } = useAdminUnsavedChangesContext();
	return (
		<MissionEditorCard onSave={onSave} title={messages.missions.beginner}>
			<Grid size={{ xs: 12, md: 4 }}>
				<AdminDropdown
					label={messages.missions.missionId}
					value={String(form.missionId)}
					disabled={disabled}
					onValueChange={(selectedValue) => {
						const missionId = Number(selectedValue);
						requestAction(() =>
							onChange(createBeginnerMissionForm(activeMission, missionId)),
						);
					}}
					options={catalog.map((mission) => ({
						value: String(mission.missionId),
						label: `${mission.missionId} ${mission.name}`,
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
				<AdminDropdown
					label={messages.status}
					value={String(form.status)}
					disabled={disabled}
					onValueChange={(selectedValue) =>
						onChange({
							...form,
							status: readBeginnerMissionStatus(Number(selectedValue)),
						})
					}
					options={[
						{ value: '0', label: '0' },
						{ value: '1', label: '1' },
						{ value: '2', label: '2' },
					]}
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
