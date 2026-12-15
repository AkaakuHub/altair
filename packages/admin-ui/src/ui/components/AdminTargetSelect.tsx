import UndoIcon from '@mui/icons-material/Undo';
import { Button } from 'link-like-ui/System/Button';
import { FormInputPrimitive } from 'link-like-ui/System/Form';
import { useRef } from 'react';
import type { AdminTargetSelectionControl } from '../../hooks/useAdminTargetSelection.ts';
import { useAdminLanguage } from '../../i18n/AdminLanguageProvider.tsx';
import { AdminField } from './AdminField.tsx';

export function AdminTargetSelect({
	label,
	selection,
	disabled = false,
	required = false,
}: Readonly<{
	label: string;
	selection: AdminTargetSelectionControl;
	disabled?: boolean;
	required?: boolean;
}>): React.ReactElement {
	const { messages } = useAdminLanguage();
	const composing = useRef(false);
	return (
		<div style={{ display: 'flex', alignItems: 'end', gap: 6 }}>
			<AdminField label={label}>
				<FormInputPrimitive
					value={selection.candidateId}
					disabled={disabled}
					required={required}
					onChange={(event) => selection.setCandidateId(event.target.value)}
					onCompositionStart={() => {
						composing.current = true;
					}}
					onCompositionEnd={() => {
						composing.current = false;
					}}
					onKeyDown={(event) => {
						if (
							event.key !== 'Enter' ||
							composing.current ||
							event.nativeEvent.isComposing
						)
							return;
						event.preventDefault();
						if (!disabled) selection.select(selection.candidateId);
					}}
				/>
			</AdminField>
			{selection.hasPendingSelection ? (
				<Button
					type="button"
					size="sm"
					variant="secondary"
					disabled={disabled}
					aria-label={messages.resetCandidate(label)}
					onClick={selection.resetCandidate}
				>
					<UndoIcon fontSize="small" />
				</Button>
			) : null}
			<Button
				type="button"
				size="sm"
				variant="secondary"
				disabled={disabled}
				aria-label={messages.selectTarget(label)}
				onClick={() => selection.select(selection.candidateId)}
			>
				{messages.select}
			</Button>
		</div>
	);
}
