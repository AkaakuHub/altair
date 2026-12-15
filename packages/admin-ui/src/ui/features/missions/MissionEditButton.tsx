import { Button } from 'link-like-ui/System/Button';

import { useAdminUnsavedChangesContext } from '../../../hooks/useAdminUnsavedChanges.ts';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';

type MissionEditButtonProps = {
	selected: boolean;
	disabled?: boolean;
	onClick: () => void;
};

export function MissionEditButton({
	selected,
	disabled = false,
	onClick,
}: MissionEditButtonProps): React.ReactElement {
	const { messages } = useAdminLanguage();
	const { requestAction } = useAdminUnsavedChangesContext();
	return (
		<Button
			disabled={disabled}
			onClick={() => requestAction(onClick)}
			variant={selected ? 'primary' : 'secondary'}
			size="sm"
		>
			{messages.edit}
		</Button>
	);
}
