import { Card, CardContent, type SxProps, type Theme } from '@mui/material';
import { ScreenTitleBar } from 'link-like-ui/Patterns/ScreenTitleBar';
import type { ReactNode } from 'react';

type AdminSectionCardProps = {
	children: ReactNode;
	title?: string | undefined;
	sx?: SxProps<Theme> | undefined;
	contentSx?: SxProps<Theme> | undefined;
};

export function AdminSectionCard({
	children,
	title,
	sx,
	contentSx,
}: AdminSectionCardProps): React.ReactElement {
	return (
		<Card variant="outlined" sx={sx ?? { mb: 3 }}>
			{title && (
				<ScreenTitleBar
					style={{ height: 'auto', minHeight: 40, padding: '10px 20px' }}
				>
					<h2
						style={{
							margin: 0,
							fontSize: '1rem',
							lineHeight: 1.35,
							fontWeight: 700,
						}}
					>
						{title}
					</h2>
				</ScreenTitleBar>
			)}
			<CardContent sx={contentSx}>{children}</CardContent>
		</Card>
	);
}
