import { Dropdown, type DropdownProps } from 'link-like-ui/System/Dropdown';
import { FormField, FormFieldLabelText } from 'link-like-ui/System/Form';

export function AdminDropdown({
	disabled,
	...props
}: DropdownProps & { disabled: boolean }) {
	return (
		<FormField
			inert={disabled}
			style={{ minWidth: 0, opacity: disabled ? 0.65 : 1 }}
		>
			<FormFieldLabelText>{props.label}</FormFieldLabelText>
			<Dropdown {...props} />
		</FormField>
	);
}
