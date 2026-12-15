import DnsIcon from '@mui/icons-material/Dns';
import PeopleIcon from '@mui/icons-material/People';
import { Button } from 'link-like-ui/System/Button';
import { useAdminLanguage } from '../../i18n/AdminLanguageProvider.tsx';
import { adminPages, type PageId, type PageScope } from '../app-pages.tsx';
import { NavigationGroup } from './NavigationGroup.tsx';

export function ServerNavigation({
	activePageId,
	onSelectPage,
	onClose,
}: Readonly<{
	activePageId: PageId | null;
	onSelectPage(pageId: PageId): void;
	onClose(): void;
}>): React.ReactElement {
	const { messages } = useAdminLanguage();
	function pages(scope: PageScope): React.ReactNode {
		return adminPages
			.filter((page) => page.scope === scope)
			.map((page) => (
				<Button
					size="sm"
					key={page.id}
					variant={page.id === activePageId ? 'primary' : 'secondary'}
					aria-current={page.id === activePageId ? 'page' : undefined}
					style={{
						width: '100%',
						justifyContent: 'flex-start',
						marginBlock: 4,
						height: 'auto',
						minHeight: 42,
						whiteSpace: 'normal',
						textAlign: 'left',
					}}
					onClick={() => {
						onSelectPage(page.id);
						onClose();
					}}
				>
					{page.icon}
					{messages.pages[page.id]}
				</Button>
			));
	}
	return (
		<>
			<NavigationGroup
				label={messages.server}
				icon={<DnsIcon />}
				depth={1}
				active={adminPages.some(
					(page) => page.scope === 'server' && page.id === activePageId,
				)}
			>
				{pages('server')}
			</NavigationGroup>
			<NavigationGroup
				label={messages.user}
				icon={<PeopleIcon />}
				depth={1}
				active={adminPages.some(
					(page) => page.scope === 'user' && page.id === activePageId,
				)}
			>
				{pages('user')}
			</NavigationGroup>
		</>
	);
}
