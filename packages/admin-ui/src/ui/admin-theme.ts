import type { PaletteMode } from '@mui/material';
import { createTheme } from '@mui/material';

export function createAdminTheme(mode: PaletteMode) {
	return createTheme({
		components: {
			MuiCard: {
				styleOverrides: {
					root: {
						border: 'none',
						boxShadow: '0 2px 12px #435c741a',
						borderRadius: 18,
					},
				},
			},
			MuiButton: {
				styleOverrides: {
					root: { fontWeight: 700, textTransform: 'none' },
					contained: {
						'&.MuiButton-colorPrimary': {
							background: 'linear-gradient(105deg,#60dafa,#978bff)',
							color: 'white',
						},
					},
				},
			},
			MuiTypography: {
				styleOverrides: {
					h4: { fontSize: 'clamp(1.4rem,3vw,2rem)', fontWeight: 800 },
					h6: { fontWeight: 700 },
				},
			},
			MuiDialog: { defaultProps: { container: modalContainer } },
			MuiPopover: { defaultProps: { container: modalContainer } },
			MuiPopper: { defaultProps: { container: modalContainer } },
		},
		palette: {
			mode,
			primary: { main: mode === 'dark' ? '#ada9ff' : '#645bd6' },
			text: { primary: mode === 'dark' ? '#fafbff' : '#516269' },
			background: {
				default: mode === 'dark' ? '#10141f' : '#f5f7fb',
			},
		},
		shape: {
			borderRadius: 12,
		},
		typography: {
			fontFamily:
				'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
		},
	});
}

function modalContainer(): HTMLElement {
	return document.fullscreenElement instanceof HTMLElement
		? document.fullscreenElement
		: document.body;
}
