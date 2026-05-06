/**
 * One-off generator: parses codigobanco scrap in agent-tools OR inline minimal list.
 * Run: node scripts/gen-brazil-banks.mjs
 */
import fs from 'fs';

const src =
  process.env.BANK_SCRAPE ??
  new URL('../../agent-tools/4750f084-7147-445c-91f6-43f29ce48519.txt', import.meta.url);
let txt = '';
try {
  txt = fs.readFileSync(src, 'utf8');
} catch {
  txt = '';
}

const OVERRIDES = {
  '341': 'Itaú Unibanco S.A.',
  '104': 'Caixa Econômica Federal',
  '001': 'Banco do Brasil S.A.',
  '237': 'Banco Bradesco S.A.',
  '033': 'Banco Santander (Brasil) S.A.',
  '077': 'Banco Inter S.A.',
  '260': 'Nu Pagamentos S.A. (Nubank)',
};

const re = /^\| \[([^\]]+)\]\([^)]+\) \| (\d{3}) \| \d+ \| ([^|]+) \|/;
const prio = (t) => {
  const s = t.trim().toLowerCase();
  if (s === 'banco') return 5;
  if (s === 'cooperativa') return 4;
  if (s === 'pagamentos') return 3;
  if (s.includes('financeira')) return 2;
  if (s === 'investimento') return 2;
  return 1;
};

const map = new Map();
for (const line of txt.split('\n')) {
  const m = line.match(re);
  if (!m) continue;
  const name = m[1].replace(/\s+/g, ' ').trim();
  const code = m[2];
  const tipo = m[3].trim();
  const prev = map.get(code);
  if (
    !prev ||
    prio(tipo) > prev.prio ||
    (prio(tipo) === prev.prio && name.length < prev.name.length)
  ) {
    map.set(code, { code, name, prio, type: tipo });
  }
}

const codes = [...map.keys()].sort((a, b) => a.localeCompare(b));
const items = codes.map((code) => ({
  code,
  name: OVERRIDES[code] ?? map.get(code).name,
}));

const body = items
  .map((i) => `  { code: '${i.code}', name: ${JSON.stringify(i.name)} },`)
  .join('\n');

const out = `/** Códigos COMPE (3 dígitos). Compilado a partir de fonte pública; não substitui o cadastro oficial do BACEN. */
export interface BrazilianBankCompe {
  code: string;
  name: string;
}

export const BRASIL_BANKS_COMPE: readonly BrazilianBankCompe[] = [
${body}
] as const;

export function formatBankCompeLabel(b: BrazilianBankCompe): string {
  return \`\${b.code} - \${b.name}\`;
}

export const BRASIL_BANK_SELECT_OPTIONS = BRASIL_BANKS_COMPE.map((b) => ({
  value: formatBankCompeLabel(b),
  label: formatBankCompeLabel(b),
}));
`;

const dest = new URL('../src/data/brasilBanksCompe.ts', import.meta.url);
fs.writeFileSync(dest, out, 'utf8');
console.log('Wrote', items.length, 'banks to', dest.pathname);
