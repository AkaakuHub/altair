import { Button } from 'link-like-ui/System/Button';
import {
	SystemModal,
	SystemModalActions,
	SystemModalContent,
	SystemModalTitle,
} from 'link-like-ui/System/SystemModal';

import { useAdminLanguage } from '../../i18n/AdminLanguageProvider.tsx';

export function DiscardChangesDialog({
	open,
	onDiscard,
	onCancel,
}: Readonly<{
	open: boolean;
	onDiscard(): void;
	onCancel(): void;
}>): React.ReactElement {
	const { messages } = useAdminLanguage();
	return (
		<SystemModal
			open={open}
			onOpenChange={(next) => {
				if (!next) onCancel();
			}}
		>
			<SystemModalContent
				role="alertdialog"
				width="sm"
				aria-describedby={undefined}
			>
				<SystemModalTitle>{messages.discardTitle}</SystemModalTitle>
				<SystemModalActions>
					<Button variant="primary" size="sm" autoFocus onClick={onCancel}>
						{messages.continueEditing}
					</Button>
					<Button variant="secondary" size="sm" onClick={onDiscard}>
						{messages.discardChanges}
					</Button>
				</SystemModalActions>
			</SystemModalContent>
		</SystemModal>
	);
}
