import { Dropdown } from 'link-like-ui/System/Dropdown';
import { useAdminLanguage } from './AdminLanguageProvider.tsx';
import { adminLanguages, isAdminLocale } from './messages.ts';

export function AdminLanguageSelect(): React.ReactElement {
	const { locale, setLocale, messages } = useAdminLanguage();
	return (
		<Dropdown
			label={messages.language}
			value={locale}
			options={adminLanguages.map(({ locale, label }) => ({
				value: locale,
				label,
				lang: locale,
			}))}
			onValueChange={(value) => {
				if (isAdminLocale(value)) setLocale(value);
			}}
		/>
	);
}
