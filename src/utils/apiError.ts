import axios from 'axios';
import type { DocumentQuota } from '../types';

/** Cota de documentos esgotada: a tela oferece o upgrade em vez de só avisar. */
export const DOCUMENT_LIMIT_CODE = 'DOCUMENT_LIMIT_REACHED';

/** Códigos que a própria tela trata, sem o aviso global do interceptor. */
export const LOCALLY_HANDLED_CODES = [DOCUMENT_LIMIT_CODE];

type ApiErrorBody = { message?: unknown; code?: unknown; quota?: unknown };

export function apiErrorCode(err: unknown): string | null {
  if (!axios.isAxiosError<ApiErrorBody>(err)) return null;
  const code = err.response?.data?.code;
  return typeof code === 'string' ? code : null;
}

export function isDocumentLimitError(err: unknown): boolean {
  return apiErrorCode(err) === DOCUMENT_LIMIT_CODE;
}

/** Cota devolvida junto do 403 do limite, quando presente. */
export function documentQuotaFromError(err: unknown): DocumentQuota | null {
  if (!axios.isAxiosError<ApiErrorBody>(err)) return null;
  const quota = err.response?.data?.quota;
  if (!quota || typeof quota !== 'object') return null;
  return quota as DocumentQuota;
}
