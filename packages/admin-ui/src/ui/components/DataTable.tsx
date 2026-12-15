import { Box, TablePagination, Typography } from '@mui/material';
import {
	TableBody,
	TableCell,
	TableHead,
	TableHeaderCell,
	TableRoot,
	TableRow,
} from 'link-like-ui/System/Table';
import type { ReactNode } from 'react';

export type DataTableColumn<Row> = {
	key: string;
	label: string;
	align?: 'left' | 'center' | 'right';
	render: (row: Row) => ReactNode;
};

export type DataTablePagination = {
	totalRows: number;
	page: number;
	rowsPerPage: number;
	onPageChange: (page: number) => void;
	onRowsPerPageChange: (rowsPerPage: number) => void;
};

type DataTableProps<Row> = {
	columns: Array<DataTableColumn<Row>>;
	rows: Row[];
	emptyText: string;
	getRowKey: (row: Row) => string;
	pagination?: DataTablePagination;
	selectedRowKey?: string | undefined;
};

export function DataTable<Row>({
	columns,
	rows,
	emptyText,
	getRowKey,
	pagination,
	selectedRowKey,
}: DataTableProps<Row>): React.ReactElement {
	if (rows.length === 0) {
		return (
			<Typography color="text.secondary" variant="body2">
				{emptyText}
			</Typography>
		);
	}
	return (
		<Box
			sx={{ borderRadius: 2, overflow: 'hidden', bgcolor: 'background.paper' }}
		>
			<Box
				sx={{
					overflowX: 'auto',
					'& thead': { position: 'sticky', top: 0, zIndex: 1 },
					'& tbody tr:hover': { bgcolor: 'action.hover' },
					'& tr[aria-selected=true]': { bgcolor: 'action.selected' },
					'& td': { color: 'text.primary', fontSize: '0.85rem' },
					'& th': { whiteSpace: 'nowrap' },
				}}
			>
				<TableRoot>
					<TableHead>
						<TableRow>
							{columns.map((column) => (
								<TableHeaderCell
									key={column.key}
									align={column.align ?? 'left'}
								>
									{column.label}
								</TableHeaderCell>
							))}
						</TableRow>
					</TableHead>
					<TableBody>
						{rows.map((row) => (
							<TableRow
								key={getRowKey(row)}
								aria-selected={
									selectedRowKey === undefined
										? undefined
										: getRowKey(row) === selectedRowKey
								}
							>
								{columns.map((column) => (
									<TableCell key={column.key} align={column.align ?? 'left'}>
										{column.render(row)}
									</TableCell>
								))}
							</TableRow>
						))}
					</TableBody>
				</TableRoot>
			</Box>
			{pagination ? (
				<TablePagination
					component="div"
					sx={{
						'& .MuiTablePagination-toolbar': {
							flexWrap: 'wrap',
							justifyContent: 'flex-end',
							rowGap: 1,
							py: 1,
						},
						'& .MuiTablePagination-spacer': { flex: '1 1 0' },
						'& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows':
							{ my: 0 },
					}}
					count={pagination.totalRows}
					page={pagination.page}
					rowsPerPage={pagination.rowsPerPage}
					rowsPerPageOptions={[25, 50, 100, 200]}
					onPageChange={(_, page) => pagination.onPageChange(page)}
					onRowsPerPageChange={(event) =>
						pagination.onRowsPerPageChange(Number(event.target.value))
					}
				/>
			) : null}
		</Box>
	);
}
