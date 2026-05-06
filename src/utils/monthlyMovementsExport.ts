/** Remove NBSP (R$ comum em pt-BR) e travessão que confundem codificação em planilhas. */
export function normalizeCsvCellText(s: string): string {
  return s
    .replace(/\u00a0/g, ' ')
    .replace(/\u202f/g, ' ')
    .replace(/\u2007/g, ' ')
    .replace(/\u2014/g, '-')
    .replace(/\u2013/g, '-');
}

export function escapeCsvField(cell: string): string {
  let c = normalizeCsvCellText(cell ?? '');
  if (/[\n\r;"]/.test(c)) {
    return `"${c.replace(/"/g, '""')}"`;
  }
  return c;
}

/** Monta o texto CSV (Unicode); a gravação usa UTF-16 LE para o Excel abrir acentos corretamente. */
export function buildCsv(headers: string[], rows: string[][], delimiter: ';' | ',') {
  const sep = delimiter === ';' ? ';' : ',';
  const lines = [
    ...(delimiter === ';' ? ['sep=;'] : []),
    headers.map((h) => escapeCsvField(h)).join(sep),
    ...rows.map((row) =>
      row.map((cell) => escapeCsvField(cell ?? '')).join(sep),
    ),
  ];
  return lines.join('\r\n');
}

/** Codifica string JS (UTF-16 interno) em UTF-16 LE + BOM (FF FE) para arquivo. */
function encodeUtf16LeWithBom(csvContent: string): Blob {
  const bom = new Uint8Array([0xff, 0xfe]);
  const len = csvContent.length;
  const body = new Uint8Array(len * 2);
  for (let i = 0; i < len; i++) {
    const code = csvContent.charCodeAt(i);
    body[i * 2] = code & 0xff;
    body[i * 2 + 1] = (code >> 8) & 0xff;
  }
  return new Blob([bom, body], {
    type: 'text/csv;charset=utf-16le',
  });
}

/**
 * Download CSV legível no Excel (Windows): UTF-16 LE + BOM.
 * UTF-8 costuma ser aberto como ANSI/cp1252, gerando "PrestaÃ§Ã£o", "EspÃ©cie", "R$Â" etc.
 */
export function downloadCsvForExcel(filename: string, csvContent: string) {
  const blob = encodeUtf16LeWithBom(csvContent);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openMonthlyMovementsPrintWindow(opts: {
  title: string;
  subtitle?: string;
  incomeSection: { heading: string; rows: string[][]; emptyText: string };
  expenseSection: { heading: string; rows: string[][]; emptyText: string };
  summaryRows: { label: string; value: string }[];
}) {
  const cols = [
    'Origem',
    'Título',
    'Valor',
    'Categoria',
    'Conta / espécie',
    'Data',
  ];

  const tableHtml = (heading: string, rows: string[][], emptyText: string) => {
    const head = `<thead><tr>${cols
      .map((c) => `<th>${escHtml(c)}</th>`)
      .join('')}</tr></thead>`;
    const body =
      rows.length === 0
        ? `<tbody><tr><td colspan="6" style="text-align:center;color:#666;padding:12px">${escHtml(
            emptyText,
          )}</td></tr></tbody>`
        : `<tbody>${rows
            .map(
              (r) =>
                `<tr>${r.map((cell) => `<td>${escHtml(cell)}</td>`).join('')}</tr>`,
            )
            .join('')}</tbody>`;
    return `<h2 style="font-size:14px;margin:20px 0 8px;border-bottom:1px solid #ccc;padding-bottom:4px">${escHtml(heading)}</h2><table style="width:100%;border-collapse:collapse;font-size:12px">${head}${body}</table>`;
  };

  const summary = `<div style="margin-top:24px;padding:12px;border:1px solid #ddd;background:#f9f9f9;font-size:12px"><strong>Resumo</strong><table style="margin-top:8px">${opts.summaryRows
    .map(
      (r) =>
        `<tr><td style="padding:4px 16px 4px 0">${escHtml(r.label)}</td><td style="font-weight:600">${escHtml(r.value)}</td></tr>`,
    )
    .join('')}</table></div>`;

  const doc = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"/><title>${escHtml(
    opts.title,
  )}</title><style>@page{margin:16mm}body{font-family:system-ui,Segoe UI,sans-serif;color:#111}table th,table td{border:1px solid #ddd;padding:6px;text-align:left}table th{background:#f0f0f0;font-weight:600}</style></head><body><h1 style="font-size:18px;margin:0 0 4px">${escHtml(
    opts.title,
  )}</h1>${
    opts.subtitle
      ? `<p style="margin:0 0 16px;font-size:12px;color:#555">${escHtml(opts.subtitle)}</p>`
      : ''
  }${tableHtml(
    opts.incomeSection.heading,
    opts.incomeSection.rows,
    opts.incomeSection.emptyText,
  )}${tableHtml(
    opts.expenseSection.heading,
    opts.expenseSection.rows,
    opts.expenseSection.emptyText,
  )}${summary}</body></html>`;

  /* Pop-up (window.open) é bloqueado por muitos navegadores; iframe oculto evita isso. */
  const iframe = document.createElement('iframe');
  iframe.setAttribute('title', 'Impressão de lançamentos');
  iframe.setAttribute('aria-hidden', 'true');
  Object.assign(iframe.style, {
    position: 'fixed',
    left: '-10000px',
    top: '0',
    width: '1px',
    height: '1px',
    border: 'none',
    visibility: 'hidden',
  });
  document.body.appendChild(iframe);

  const idoc = iframe.contentDocument;
  const iwin = iframe.contentWindow;
  if (!idoc || !iwin) {
    iframe.remove();
    return false;
  }

  idoc.open();
  idoc.write(doc);
  idoc.close();

  const cleanup = () => {
    iframe.remove();
  };

  const runPrint = () => {
    try {
      iwin.focus();
      iwin.print();
    } finally {
      /* Aguardar o diálogo de impressão antes de remover o iframe */
      setTimeout(cleanup, 1000);
    }
  };

  requestAnimationFrame(() => {
    setTimeout(runPrint, 150);
  });
  return true;
}
