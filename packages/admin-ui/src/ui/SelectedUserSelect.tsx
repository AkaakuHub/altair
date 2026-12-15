import type { AdminStateResponse } from '@altair/runtime/admin/dto/admin-state-response-schema.ts';
import { useEffect } from 'react';
import { useAdminFormMutation } from '../hooks/useAdminFormMutation.ts';
import { useAdminUnsavedChangesContext } from '../hooks/useAdminUnsavedChanges.ts';
import { useAdminLanguage } from '../i18n/AdminLanguageProvider.tsx';
import { PlayerDropdown } from './components/PlayerDropdown.tsx';
import { getSelectedAdminPlayerId } from './features/player-state.ts';

type SelectedUserSelectProps = {
	data: AdminStateResponse;
	onReload: () => Promise<void>;
	onErrorChange: (message: string | null) => void;
};

export function SelectedUserSelect({
	data,
	onReload,
	onErrorChange,
}: SelectedUserSelectProps): React.ReactElement {
	const { messages } = useAdminLanguage();
	const { requestAction } = useAdminUnsavedChangesContext();
	const selectedAdminPlayerId = getSelectedAdminPlayerId(data);
	const { isSubmitting, submitForm, clearError } = useAdminFormMutation(
		onReload,
		{ onErrorChange },
	);
	useEffect(() => () => clearError(), [clearError]);
	return (
		<PlayerDropdown
			label={messages.selectedUser}
			users={data.state.registeredUsers}
			value={selectedAdminPlayerId}
			disabled={isSubmitting}
			onValueChange={(playerId) => {
				if (playerId !== selectedAdminPlayerId)
					requestAction(
						() => void submitForm('/admin/selected-user', { playerId }),
					);
			}}
		/>
	);
}
