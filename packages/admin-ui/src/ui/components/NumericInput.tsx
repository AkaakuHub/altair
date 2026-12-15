import {
	type FormInputFieldProps,
	FormInputPrimitive,
} from 'link-like-ui/System/Form';
import { AdminField } from './AdminField.tsx';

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
		<AdminField label={label}>
			<FormInputPrimitive
				type="number"
				value={value}
				disabled={disabled}
				required
				{...{ min, max, step, form }}
				onChange={(event) => onValueChange(event.target.value)}
				onBlur={onBlur}
				onKeyDown={onKeyDown}
			/>
		</AdminField>
	);
}
