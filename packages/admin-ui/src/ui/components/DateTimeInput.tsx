import { FormInputPrimitive } from 'link-like-ui/System/Form';
import type { DateTimeDraft } from '../../domain/forms/dateTimeDraft.ts';
import { AdminField } from './AdminField.tsx';

export function DateTimeInput({
	label,
	value,
	disabled,
	required = true,
	onChange,
}: Readonly<{
	label: string;
	value: DateTimeDraft;
	disabled: boolean;
	required?: boolean;
	onChange(value: DateTimeDraft): void;
}>): React.ReactElement {
	return (
		<AdminField label={label}>
			<FormInputPrimitive
				required={required}
				type="datetime-local"
				value={value.value}
				disabled={disabled}
				onChange={(event) => onChange({ ...value, value: event.target.value })}
				step={0.001}
			/>
		</AdminField>
	);
}
