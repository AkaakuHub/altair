import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Collapse } from '@mui/material';
import { Button } from 'link-like-ui/System/Button';
import { type ReactNode, useEffect, useId, useState } from 'react';

export function NavigationGroup({
	label,
	icon,
	active,
	depth = 0,
	children,
}: Readonly<{
	label: string;
	icon?: ReactNode;
	active: boolean;
	depth?: number;
	children: ReactNode;
}>): React.ReactElement {
	const [open, setOpen] = useState(active);
	const id = useId();
	useEffect(() => {
		if (active) setOpen(true);
	}, [active]);
	return (
		<>
			<Button
				variant="secondary"
				size="sm"
				onClick={() => setOpen((current) => !current)}
				aria-expanded={open}
				aria-controls={id}
				style={{
					width: '100%',
					marginBlock: 6,
					paddingInlineStart: 16 + depth * 12,
					height: 'auto',
					minHeight: 44,
				}}
			>
				{icon}
				<span style={{ flex: 1, textAlign: 'left', whiteSpace: 'normal' }}>
					{label}
				</span>
				{open ? <ExpandLessIcon /> : <ExpandMoreIcon />}
			</Button>
			<Collapse in={open} id={id}>
				{children}
			</Collapse>
		</>
	);
}
