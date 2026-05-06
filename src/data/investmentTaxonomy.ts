/**
 * Rótulos em português para o seletor de instrumentos (mercado BR + ativos internacionais).
 */
export const INVESTMENT_INSTRUMENT_OPTIONS: { value: string; label: string }[] =
  [
    { value: 'CDB', label: 'CDB — Certificado de Depósito Bancário' },
    { value: 'LCI', label: 'LCI — Letra de Crédito Imobiliário' },
    { value: 'LCA', label: 'LCA — Letra de Crédito do Agronegócio' },
    { value: 'LC', label: 'LC — Letra de Câmbio' },
    { value: 'LF', label: 'LF — Letra Financeira' },
    { value: 'DEBENTURA', label: 'Debênture' },
    {
      value: 'DEBENTURA_INFRAESTRUTURA',
      label: 'Debênture incentivada (infraestrutura)',
    },
    { value: 'CRI', label: 'CRI — Certificado de Recebíveis Imobiliários' },
    { value: 'CRA', label: 'CRA — Certificado de Recebíveis do Agronegócio' },
    { value: 'COE', label: 'COE — Certificado de Operações Estruturadas' },
    { value: 'LIG', label: 'LIG — Letra Imobiliária Garantida' },
    { value: 'POUPANCA', label: 'Poupança' },
    {
      value: 'TESOURO',
      label: 'Tesouro Direto (prefixado, Selic, IPCA+, etc.)',
    },
    { value: 'FUNDO_RENDA_FIXA', label: 'Fundo de renda fixa' },
    { value: 'FUNDO_MULTIMERCADO', label: 'Fundo multimercado' },
    { value: 'FUNDO_CAMBIAL', label: 'Fundo cambial' },
    { value: 'FUNDO_ACOES', label: 'Fundo de ações' },
    { value: 'FUNDO_INDEXADO', label: 'Fundo indexado (ETF/carteira passiva)' },
    { value: 'FIDC', label: 'FIDC — Fundo de investimento em direitos creditórios' },
    { value: 'FIA', label: 'FIA — Fundo de investimento em ações' },
    { value: 'ACAO', label: 'Ação (ações ordinárias / preferenciais)' },
    { value: 'ETF', label: 'ETF — fundo negociado em bolsa (Brasil)' },
    { value: 'ETF_EXTERIOR', label: 'ETF internacional' },
    { value: 'BDR', label: 'BDR — recibo de ação no exterior' },
    { value: 'FII', label: 'FII — fundo imobiliário' },
    { value: 'OPCAO_ACAO', label: 'Opção sobre ação' },
    { value: 'MINI_CONTRATO', label: 'Mini contrato (índice/dólar)' },
    { value: 'TERMO', label: 'Termo (ações/índice)' },
    { value: 'SWAP', label: 'Swap / derivativo de taxa' },
    { value: 'ACION_EXTERIOR', label: 'Ação no exterior' },
    { value: 'REIT', label: 'REIT (imóveis no exterior)' },
    { value: 'PREVIDENCIA_ABERTO', label: 'Previdência privada PGBL/VGBL (aberto)' },
    {
      value: 'PREVIDENCIA_FECHADO',
      label: 'Previdência fundo fechado / plano corporativo',
    },
    { value: 'TITULO_CAPITALIZACAO', label: 'Título de capitalização' },
    { value: 'LETRA_PROMISSORIA', label: 'Letra promissória' },
    { value: 'NOTA_PROMISSORIA', label: 'Nota promissória' },
    { value: 'EMPRESTIMO_MARGEM', label: 'Empréstimo com margem (alavancagem)' },
    { value: 'CRYPTO', label: 'Criptoativo' },
    { value: 'STABLECOIN', label: 'Stablecoin' },
    { value: 'NFT', label: 'NFT / colecionável digital' },
    { value: 'OUTRO', label: 'Outro instrumento' },
  ];

export const INVESTMENT_CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: 'RENDA_FIXA', label: 'Renda fixa' },
  { value: 'RENDA_VARIAVEL', label: 'Renda variável' },
  { value: 'CRYPTO', label: 'Criptoativos' },
];

export const INVESTMENT_YIELD_TYPE_OPTIONS: { value: string; label: string }[] =
  [
    { value: 'PREFIXADO', label: 'Prefixado' },
    { value: 'POS_FIXADO', label: 'Pós-fixado' },
    { value: 'HIBRIDO', label: 'Híbrido' },
  ];

export const INVESTMENT_LIQUIDITY_OPTIONS: { value: string; label: string }[] = [
  { value: 'IMEDIATA', label: 'Liquidez imediata' },
  { value: 'D1', label: 'D+1' },
  { value: 'D30', label: 'Até ~30 dias' },
  { value: 'VENCIMENTO', label: 'No vencimento' },
];

export function instrumentLabel(type: string): string {
  return (
    INVESTMENT_INSTRUMENT_OPTIONS.find((o) => o.value === type)?.label ?? type
  );
}

export function categoryLabel(cat: string): string {
  return (
    INVESTMENT_CATEGORY_OPTIONS.find((o) => o.value === cat)?.label ?? cat
  );
}

export function liquidityLabel(liq: string): string {
  return (
    INVESTMENT_LIQUIDITY_OPTIONS.find((o) => o.value === liq)?.label ?? liq
  );
}

export function yieldTypeLabel(y: string): string {
  return (
    INVESTMENT_YIELD_TYPE_OPTIONS.find((o) => o.value === y)?.label ?? y
  );
}
