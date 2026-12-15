import CloseIcon from '@mui/icons-material/Close';
import DnsIcon from '@mui/icons-material/Dns';
import { Drawer, List } from '@mui/material';
import { ScreenTitleBar } from 'link-like-ui/Patterns/ScreenTitleBar';
import { Button, buttonVariants } from 'link-like-ui/System/Button';
import type { ReactNode } from 'react';
import { useAdminLanguage } from '../i18n/AdminLanguageProvider.tsx';
import type { PageId } from './app-pages.tsx';
import { NavigationGroup } from './navigation/NavigationGroup.tsx';
import { ServerNavigation } from './navigation/ServerNavigation.tsx';

type AdminNavigationProps = Readonly<{
	activePageId: PageId | null;
	isExtensionRoute: boolean;
	isOpen: boolean;
	onClose(): void;
	onSelectPage(pageId: PageId): void;
	extensionNavigation?: ReactNode;
}>;

export function AdminNavigation({
	activePageId,
	isExtensionRoute,
	isOpen,
	onClose,
	onSelectPage,
	extensionNavigation,
}: AdminNavigationProps): React.ReactElement {
	const { messages } = useAdminLanguage();
	return (
		<Drawer
			variant="temporary"
			open={isOpen}
			onClose={onClose}
			ModalProps={{ keepMounted: true }}
			slotProps={{
				paper: { component: 'nav', 'aria-label': messages.mainMenu },
			}}
			sx={{
				'& .MuiDrawer-paper': {
					width: 330,
					maxWidth: '90vw',
					boxSizing: 'border-box',
				},
			}}
		>
			<ScreenTitleBar style={{ minHeight: 60, marginBottom: 12 }}>
				<div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
					<Button
						size="sm"
						variant="secondary"
						aria-label={messages.closeNavigation}
						onClick={onClose}
					>
						<CloseIcon />
					</Button>
					{messages.management}
				</div>
			</ScreenTitleBar>
			<a href="/control" className={buttonVariants({ variant: 'secondary' })}>
				{messages.users.control}
			</a>
			<List dense sx={{ px: 1 }}>
				{extensionNavigation}
				<NavigationGroup
					label={messages.management}
					icon={<DnsIcon />}
					active={!isExtensionRoute}
				>
					<ServerNavigation
						activePageId={activePageId}
						onSelectPage={onSelectPage}
						onClose={onClose}
					/>
				</NavigationGroup>
			</List>
		</Drawer>
	);
}
