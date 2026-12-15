import { Dialog, DialogActions, DialogTitle } from '@mui/material';
import { Button } from 'link-like-ui/System/Button';
import { useId } from 'react';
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
	const titleId = useId();
	return (
		<Dialog
			open={open}
			onClose={onCancel}
			aria-labelledby={titleId}
			role="alertdialog"
			fullWidth
			maxWidth="xs"
		>
			<DialogTitle id={titleId}>{messages.discardTitle}</DialogTitle>
			<DialogActions>
				<Button variant="primary" autoFocus onClick={onCancel}>
					{messages.continueEditing}
				</Button>
				<Button variant="secondary" onClick={onDiscard}>
					{messages.discardChanges}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
