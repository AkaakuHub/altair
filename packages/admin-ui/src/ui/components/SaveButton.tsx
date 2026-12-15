import SaveIcon from '@mui/icons-material/Save';
import { Button } from 'link-like-ui/System/Button';
import { useAdminLanguage } from '../../i18n/AdminLanguageProvider.tsx';

type SaveButtonProps = {
	label?: string;
	disabled?: boolean;
	loading?: boolean;
	fullWidth?: boolean;
	size?: 'small' | 'medium' | 'large';
	onClick?: () => void;
	type?: 'button' | 'submit';
};

export function SaveButton({
	label,
	disabled = false,
	loading = false,
	fullWidth = false,
	size = 'medium',
	onClick,
	type = 'button',
}: SaveButtonProps): React.ReactElement {
	const { messages } = useAdminLanguage();
	return (
		<Button
			type={type}
			size={size === 'small' ? 'sm' : size === 'medium' ? 'md' : 'lg'}
			style={{ width: fullWidth ? '100%' : 'auto' }}
			variant="primary"
			disabled={disabled || loading}
			aria-busy={loading}
			onClick={onClick}
		>
			<SaveIcon />
			{label ?? messages.save}
		</Button>
	);
}
