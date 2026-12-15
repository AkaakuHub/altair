import type { AdminStateResponse } from '@altair/runtime/admin/dto/admin-state-response-schema.ts';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import { Toggle } from 'link-like-ui/System/Toggle';
import type { AdminFormValues } from '../../../form-value.ts';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { AdminSectionCard } from '../../components/AdminSectionCard.tsx';

type MaintenanceModePanelProps = {
	data: AdminStateResponse;
	isSubmitting: boolean;
	submitForm: (path: string, values: AdminFormValues) => Promise<void>;
};

export function MaintenanceModePanel({
	data,
	isSubmitting,
	submitForm,
}: MaintenanceModePanelProps): React.ReactElement {
	const { messages } = useAdminLanguage();
	const isEnabled = data.state.maintenanceMode.isEnabled;
	return (
		<AdminSectionCard title={messages.serverSettings.maintenance}>
			<div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
				<Toggle
					aria-label={messages.serverSettings.maintenance}
					pressed={isEnabled}
					disabled={isSubmitting}
					onPressedChange={(checked) => {
						void submitForm('/admin/maintenance-mode', {
							isEnabled: checked,
						});
					}}
				>
					<PowerSettingsNewIcon />
				</Toggle>
				{isEnabled ? messages.serverSettings.on : messages.serverSettings.off}
			</div>
		</AdminSectionCard>
	);
}
