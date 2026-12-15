import DarkModeIcon from '@mui/icons-material/DarkMode';
import DevicesIcon from '@mui/icons-material/Devices';
import LightModeIcon from '@mui/icons-material/LightMode';
import { Tooltip } from '@mui/material';
import { Button } from 'link-like-ui/System/Button';
import { useAdminLanguage } from '../i18n/AdminLanguageProvider.tsx';
import type { AdminThemeMode } from './AdminApp.tsx';

type ThemeModeToggleProps = {
	mode: AdminThemeMode;
	onChange: (mode: AdminThemeMode) => void;
};

const nextThemeModeByCurrentMode: Record<AdminThemeMode, AdminThemeMode> = {
	device: 'light',
	light: 'dark',
	dark: 'device',
};

export function ThemeModeToggle({
	mode,
	onChange,
}: ThemeModeToggleProps): React.ReactElement {
	const { messages } = useAdminLanguage();
	const nextMode = nextThemeModeByCurrentMode[mode];

	const title = {
		device: messages.themeDevice,
		light: messages.themeLight,
		dark: messages.themeDark,
	}[nextMode];
	return (
		<Tooltip title={title}>
			<Button
				style={{ width: 38, height: 38, padding: 0, flexShrink: 0 }}
				variant="secondary"
				size="sm"
				aria-label={title}
				onClick={() => onChange(nextMode)}
			>
				{mode === 'device' ? <DevicesIcon /> : null}
				{mode === 'light' ? <LightModeIcon /> : null}
				{mode === 'dark' ? <DarkModeIcon /> : null}
			</Button>
		</Tooltip>
	);
}
