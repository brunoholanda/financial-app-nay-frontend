/** Formata valores guardados em centavos (ex.: 4900 → R$ 49,00). */
export function formatCents(cents: number, currency = 'BRL'): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency,
  });
}
