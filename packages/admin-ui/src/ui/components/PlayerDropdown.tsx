import type { AdminRegisteredUser } from '@altair/runtime/admin/dto/admin-visible-state-schema.ts';
import { Dropdown } from 'link-like-ui/System/Dropdown';
export function PlayerDropdown({
	label,
	value,
	users,
	disabled,
	onValueChange,
}: {
	label: string;
	value: string;
	users: readonly AdminRegisteredUser[];
	disabled: boolean;
	onValueChange: (id: string) => void;
}) {
	return (
		<div inert={disabled} style={{ minWidth: 0 }}>
			<Dropdown
				label={label}
				value={value}
				options={users.map((user) => ({
					value: user.playerId,
					label: `${user.playerName} ${user.playerId}`,
				}))}
				onValueChange={onValueChange}
			/>
		</div>
	);
}
