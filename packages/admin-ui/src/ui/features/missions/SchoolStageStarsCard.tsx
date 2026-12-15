import { Grid } from '@mui/material';
import { FormInputPrimitive } from 'link-like-ui/System/Form';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { AdminField } from '../../components/AdminField.tsx';
import { AdminSectionCard } from '../../components/AdminSectionCard.tsx';

export function SchoolStageStarsCard({
	stars,
}: {
	stars: number;
}): React.ReactElement {
	const { messages } = useAdminLanguage();
	return (
		<AdminSectionCard title={messages.missions.schoolStageStars} sx={{ mb: 0 }}>
			<Grid container spacing={2}>
				<Grid size={{ xs: 12, md: 6 }}>
					<AdminField label={messages.missions.stars}>
						<FormInputPrimitive value={stars} readOnly />
					</AdminField>
				</Grid>
				<Grid size={{ xs: 12, md: 6 }}>
					<AdminField label={messages.missions.source}>
						<FormInputPrimitive
							value={messages.missions.questProgress}
							readOnly
						/>
					</AdminField>
				</Grid>
			</Grid>
		</AdminSectionCard>
	);
}
