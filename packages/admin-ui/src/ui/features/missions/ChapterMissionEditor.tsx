import { Grid } from '@mui/material';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { AdminToggle } from '../../components/AdminToggle.tsx';
import { NumericInput } from '../../components/NumericInput.tsx';
import { SaveButton } from '../../components/SaveButton.tsx';
import {
	MissionEditorCard,
	type MissionEditorProps,
} from './MissionEditorCard.tsx';
import type { ChapterMissionForm } from './mission-model.ts';

export function ChapterMissionEditor({
	form,
	disabled,
	isSaveDisabled,
	isSubmitting,
	onChange,
	onSave,
}: MissionEditorProps<ChapterMissionForm>): React.ReactElement {
	const { messages } = useAdminLanguage();
	return (
		<MissionEditorCard onSave={onSave} title={messages.missions.chapter}>
			<Grid size={{ xs: 12, md: 3 }}>
				<NumericInput
					label={messages.missions.missionId}
					value={form.missionId}
					disabled={disabled}
					min={1}
					max={9_999_999_999}
					step={1}
					onValueChange={(missionId) => onChange({ ...form, missionId })}
				/>
			</Grid>
			<Grid size={{ xs: 12, md: 3 }}>
				<NumericInput
					label={messages.missions.achievedCount}
					value={form.achievedNum}
					disabled={disabled}
					min={0}
					max={999_999_999}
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
			<Grid size={{ xs: 12, md: 2 }}>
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
