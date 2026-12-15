import CheckIcon from '@mui/icons-material/Check';
import RemoveIcon from '@mui/icons-material/Remove';
import { Toggle } from 'link-like-ui/System/Toggle';
import { useId } from 'react';

type Props = {
	label: string;
	pressed: boolean;
	disabled?: boolean;
	showLabel?: boolean;
	onPressedChange: (pressed: boolean) => void;
};

export function AdminToggle({ label, showLabel, ...props }: Props) {
	const id = useId();
	const toggle = (
		<Toggle id={id} type="button" {...props} aria-label={label}>
			{props.pressed ? (
				<CheckIcon fontSize="small" />
			) : (
				<RemoveIcon fontSize="small" />
			)}
		</Toggle>
	);
	return showLabel ? (
		<label
			htmlFor={id}
			style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
		>
			{toggle}
			{label}
		</label>
	) : (
		toggle
	);
}
