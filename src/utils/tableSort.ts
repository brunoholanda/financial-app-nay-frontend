import type { TableProps } from 'antd';
import type { SorterResult } from 'antd/es/table/interface';

export type SortOrder = 'ASC' | 'DESC';

export type ListSortParams = {
  sortBy?: string;
  order?: SortOrder;
};

export type TableSortState = {
  sortBy: string;
  order: SortOrder;
};

/** Whitelists alinhadas às APIs Nest (sortBy). */
export const BILL_SORT_FIELDS = [
  'title',
  'amount',
  'dueDate',
  'paidAt',
  'isPaid',
  'createdAt',
] as const;

export const DOCUMENT_SORT_FIELDS = [
  'kind',
  'description',
  'originalFileName',
  'sizeBytes',
  'personScope',
  'createdAt',
] as const;

export const INSURANCE_SORT_FIELDS = [
  'title',
  'insuranceType',
  'insurerName',
  'premiumTotal',
  'validityStart',
  'validityEnd',
  'createdAt',
] as const;

export const TRANSACTION_SORT_FIELDS = [
  'date',
  'title',
  'amount',
  'type',
  'paymentSource',
  'category.name',
  'workspaceAccount.name',
  'createdAt',
] as const;

export const RECURRING_SORT_FIELDS = [
  'title',
  'amount',
  'type',
  'debitDayOfMonth',
  'startDate',
  'endDate',
  'cancelledAt',
  'createdAt',
] as const;

export const SAVINGS_SORT_FIELDS = [
  'title',
  'referenceAmount',
  'paidAmount',
  'savedAmount',
  'date',
  'description',
  'createdAt',
] as const;

export const INVESTMENT_SORT_FIELDS = [
  'name',
  'instrumentType',
  'investedAmount',
  'currentAmount',
  'liquidityType',
  'startDate',
  'endDate',
  'workspaceAccount.name',
  'createdAt',
] as const;

export const CATEGORY_SORT_FIELDS = ['name', 'type', 'createdAt'] as const;

export const USER_SORT_FIELDS = [
  'name',
  'email',
  'isActive',
  'createdAt',
] as const;

export const WORKSPACE_ACCOUNT_SORT_FIELDS = [
  'name',
  'bankName',
  'branch',
  'accountNumber',
  'pixKeyPrimary',
  'createdAt',
] as const;

export const INVESTMENT_CASHFLOW_SORT_FIELDS = [
  'date',
  'kind',
  'amount',
  'createdAt',
] as const;

export const YIELD_HISTORY_SORT_FIELDS = [
  'date',
  'value',
  'dailyYield',
  'createdAt',
] as const;

/** Drop sortBy values that the API does not accept (computed columns). */
export function sanitizeListSort(
  sort: ListSortParams | TableSortState | undefined,
  allowed: readonly string[],
): ListSortParams | undefined {
  if (!sort?.sortBy || !allowed.includes(sort.sortBy)) {
    return undefined;
  }
  return {
    sortBy: sort.sortBy,
    order: sort.order === 'DESC' ? 'DESC' : 'ASC',
  };
}

/** Parse Ant Design Table sorter into API sort params. */
export function sorterToApiParams<T>(
  sorter: SorterResult<T> | SorterResult<T>[],
  fallback?: TableSortState,
): TableSortState | undefined {
  const s = Array.isArray(sorter) ? sorter[0] : sorter;
  const field = (s?.columnKey ?? s?.field) as string | undefined;
  if (!field || !s?.order) {
    return fallback;
  }
  return {
    sortBy: String(field),
    order: s.order === 'ascend' ? 'ASC' : 'DESC',
  };
}

export function sortOrderForColumn(
  sort: TableSortState | undefined,
  columnKey: string,
): 'ascend' | 'descend' | null {
  if (!sort || sort.sortBy !== columnKey) return null;
  return sort.order === 'ASC' ? 'ascend' : 'descend';
}

export function compareText(a: string | null | undefined, b: string | null | undefined) {
  return (a ?? '').localeCompare(b ?? '', 'pt-BR', { sensitivity: 'base' });
}

export function compareNumber(
  a: string | number | null | undefined,
  b: string | number | null | undefined,
) {
  const na = typeof a === 'number' ? a : Number.parseFloat(String(a ?? ''));
  const nb = typeof b === 'number' ? b : Number.parseFloat(String(b ?? ''));
  const xa = Number.isFinite(na) ? na : 0;
  const xb = Number.isFinite(nb) ? nb : 0;
  return xa - xb;
}

export function compareDate(
  a: string | Date | null | undefined,
  b: string | Date | null | undefined,
) {
  const sa =
    a instanceof Date
      ? a.toISOString()
      : String(a ?? '');
  const sb =
    b instanceof Date
      ? b.toISOString()
      : String(b ?? '');
  return sa.localeCompare(sb);
}

export function compareBool(a: boolean | null | undefined, b: boolean | null | undefined) {
  return Number(Boolean(a)) - Number(Boolean(b));
}

/** Remote-sort Table onChange helper: only reacts to sorter changes. */
export function onTableSortChange<T>(
  setSort: (next: TableSortState | undefined) => void,
  fallback?: TableSortState,
): NonNullable<TableProps<T>['onChange']> {
  return (_pagination, _filters, sorter) => {
    setSort(sorterToApiParams(sorter, fallback));
  };
}
