import { FormField, FormFieldLabelText } from 'link-like-ui/System/Form';
import { cloneElement, type ReactElement, useId } from 'react';

export function AdminField({
	label,
	children,
}: {
	label: string;
	children: ReactElement<{ id?: string }>;
}) {
	const id = useId();
	return (
		<FormField>
			<label htmlFor={id}>
				<FormFieldLabelText>{label}</FormFieldLabelText>
			</label>
			{cloneElement(children, { id })}
		</FormField>
	);
}
