import type { GachaSeriesSummary } from '@altair/runtime/admin/dto/admin-seed-schema.ts';
import { useAdminUnsavedChangesContext } from '../../../hooks/useAdminUnsavedChanges.ts';
import { useAdminLanguage } from '../../../i18n/AdminLanguageProvider.tsx';
import { AdminDropdown } from '../../components/AdminDropdown.tsx';

type GachaSeriesSelectProps = {
	seriesList: GachaSeriesSummary[];
	value: number;
	disabled?: boolean;
	onChange: (value: number) => void;
};

export function GachaSeriesSelect({
	seriesList,
	value,
	disabled = false,
	onChange,
}: GachaSeriesSelectProps): React.ReactElement {
	const { messages } = useAdminLanguage();
	const { requestAction } = useAdminUnsavedChangesContext();
	return (
		<AdminDropdown
			label={messages.gacha.series}
			value={String(value)}
			disabled={disabled}
			onValueChange={(selectedValue) => {
				const nextValue = Number(selectedValue);
				requestAction(() => onChange(nextValue));
			}}
			options={seriesList.map((series) => ({
				value: String(series.gachaSeriesId),
				label: `${series.gachaSeriesId} ${series.title} ${series.timeLimitGachaEndTime}`,
			}))}
		/>
	);
}
