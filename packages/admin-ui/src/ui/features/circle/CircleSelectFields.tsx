import type { AdminRegisteredUser } from '@altair/runtime/admin/dto/admin-visible-state-schema.ts';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { AdminDropdown } from '../../components/AdminDropdown.tsx';
import { PlayerDropdown } from '../../components/PlayerDropdown.tsx';

export function UserSelect({
	label,
	users,
	disabled = false,
	value,
	onChange,
}: {
	label: string;
	users: AdminRegisteredUser[];
	disabled?: boolean;
	value: string;
	onChange: (value: string) => void;
}): React.ReactElement {
	return (
		<PlayerDropdown
			label={label}
			users={users}
			value={value}
			disabled={disabled}
			onValueChange={onChange}
		/>
	);
}

export function PositionSelect({
	disabled = false,
	value,
	onChange,
}: {
	disabled?: boolean;
	value: number;
	onChange: (value: number) => void;
}): React.ReactElement {
	const { messages } = useAdminLanguage();
	return (
		<AdminDropdown
			label={messages.circle.position}
			value={String(value)}
			disabled={disabled}
			onValueChange={(selectedValue) => onChange(Number(selectedValue))}
			options={[
				{ value: '0', label: messages.circle.member },
				{ value: '1', label: messages.circle.leader },
				{ value: '2', label: messages.circle.subleader },
			]}
		/>
	);
}
