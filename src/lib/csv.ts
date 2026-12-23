export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number | boolean | null | undefined | Date;
}

const fmtData = (d: Date) =>
  d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });

const cellValue = (v: string | number | boolean | null | undefined | Date): string => {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return fmtData(v);
  return String(v);
};

const needsQuotes = (s: string) =>
  s.includes(';') || s.includes('"') || s.includes('\n') || s.includes('\r') || s.includes("'");

const escapeCell = (s: string) => (needsQuotes(s) ? `"${s.replace(/"/g, '""')}"` : s);

export function esportaCsv<T>(righe: T[], colonne: CsvColumn<T>[], nomeFile: string): void {
  const lines: string[] = [];

  lines.push(colonne.map((c) => escapeCell(c.header)).join(';'));

  for (const riga of righe) {
    lines.push(colonne.map((c) => escapeCell(cellValue(c.value(riga)))).join(';'));
  }

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeFile;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const csvFileDate = (d: Date = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
};

/* ── Lettura di un file CSV ── */

export type SeparatoreCsv = ';' | ',' | '\t';

/* Sceglie il separatore piu' usato nella prima riga (fuori dalle virgolette) */
export function rilevaSeparatore(testo: string): SeparatoreCsv {
  const prima = testo.replace(/^﻿/, '').split(/\r\n|\n|\r/, 1)[0] ?? '';
  let inVirgolette = false;
  const conta: Record<SeparatoreCsv, number> = { ';': 0, ',': 0, '\t': 0 };
  for (const c of prima) {
    if (c === '"') inVirgolette = !inVirgolette;
    else if (!inVirgolette && (c === ';' || c === ',' || c === '\t')) conta[c] += 1;
  }
  if (conta[';'] >= conta[','] && conta[';'] >= conta['\t'] && conta[';'] > 0) return ';';
  if (conta['\t'] > conta[','] && conta['\t'] > 0) return '\t';
  if (conta[','] > 0) return ',';
  return ';';
}

/* Legge il testo CSV in righe di celle: gestisce virgolette, separatori e "a capo" dentro le celle */
export function leggiCsv(testo: string, separatore: SeparatoreCsv): string[][] {
  const t = testo.replace(/^﻿/, '');
  const righe: string[][] = [];
  let riga: string[] = [];
  let cella = '';
  let inVirgolette = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inVirgolette) {
      if (c === '"') {
        if (t[i + 1] === '"') { cella += '"'; i++; } else inVirgolette = false;
      } else cella += c;
    } else if (c === '"') {
      inVirgolette = true;
    } else if (c === separatore) {
      riga.push(cella); cella = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      riga.push(cella); cella = '';
      righe.push(riga); riga = [];
    } else cella += c;
  }
  if (cella !== '' || riga.length > 0) { riga.push(cella); righe.push(riga); }
  return righe.filter((r) => r.some((x) => x.trim() !== ''));
}

/* Confronto di intestazioni e valori: senza maiuscole e spazi doppi */
export const norm = (s: string | null) => (s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

/* Sì/No scritto nei modi più comuni; undefined se vuoto o non riconosciuto */
export const leggiSiNo = (v: string): boolean | undefined => {
  const t = norm(v);
  if (['si', 'sì', 's', 'x', '1', 'true', 'vero', 'yes', 'y'].includes(t)) return true;
  if (['no', 'n', '0', 'false', 'falso'].includes(t)) return false;
  return undefined;
};
