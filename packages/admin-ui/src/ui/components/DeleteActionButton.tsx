import DeleteIcon from '@mui/icons-material/Delete';
import { Button, type ButtonProps } from 'link-like-ui/System/Button';
import { useAdminLanguage } from '../../i18n/AdminLanguageProvider.tsx';

type DeleteActionButtonProps = Omit<ButtonProps, 'children' | 'variant'> & {
	label?: string;
	fullWidth?: boolean;
};
export function DeleteActionButton({
	label,
	fullWidth,
	...props
}: DeleteActionButtonProps) {
	const { messages } = useAdminLanguage();
	return (
		<Button
			type="button"
			size="sm"
			variant="secondary"
			style={{ width: fullWidth ? '100%' : undefined, color: '#b93458' }}
			{...props}
		>
			<DeleteIcon />
			{label ?? messages.remove}
		</Button>
	);
}
