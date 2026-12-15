import {
	FormInputField,
	type FormInputFieldProps,
} from 'link-like-ui/System/Form';

export function NumericInput({
	label,
	value,
	onValueChange,
	disabled = false,
	min,
	max,
	step = 'any',
	form,
	onBlur,
	onKeyDown,
}: Readonly<{
	label: string;
	value: string;
	onValueChange(value: string): void;
	disabled?: boolean;
	min?: number;
	max?: number;
	step?: number | 'any';
	form?: string;
}> &
	Pick<FormInputFieldProps, 'onBlur' | 'onKeyDown'>): React.ReactElement {
	return (
		<FormInputField
			type="number"
			label={label}
			aria-label={label}
			requiredText="*"
			value={value}
			disabled={disabled}
			required
			{...{ min, max, step, form }}
			onChange={(event) => onValueChange(event.target.value)}
			onBlur={onBlur}
			onKeyDown={onKeyDown}
		/>
	);
}
