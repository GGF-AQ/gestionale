import { useMemo, useState } from 'react';
import { Check, FileDown, FileUp, Loader2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { esportaCsv, leggiCsv, rilevaSeparatore, type CsvColumn } from '@/lib/csv';
import { leggiTutte } from '@/lib/leggiTutte';
import { CAMPI_MAGAZZINO, preparaMagazzino, type ArticoloEsistente, type CampoMagazzino } from '@/lib/articoli';
import { selectClass } from '@/lib/ui';
import type { Tipologia } from '@/lib/types';

interface Props {
  tipologie: Tipologia[];
  onClose: () => void;
  onFatto: () => void;
}

const MAPPA_VUOTA = Object.fromEntries(CAMPI_MAGAZZINO.map((c) => [c.chiave, -1])) as Record<CampoMagazzino, number>;

/* UTF-8, oppure la codifica del vecchio Excel se il file non è UTF-8 valido */
const decodifica = (buf: ArrayBuffer) => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('windows-1252').decode(buf);
  }
};

const scaricaModello = () => {
  const esempio: Partial<Record<CampoMagazzino, string>> = { tipologia: 'Corda statica', anno: '2024', quantita: '1', marca: 'Marca', modello: 'Modello', lunghezza: '50' };
  const colonne: CsvColumn<typeof esempio>[] = CAMPI_MAGAZZINO.map((c) => ({
    header: c.alias[0].charAt(0).toUpperCase() + c.alias[0].slice(1),
    value: (r) => r[c.chiave],
  }));
  esportaCsv([esempio], colonne, 'modello-magazzino.csv');
};

export default function ImportaMagazzinoCsv({ tipologie, onClose, onFatto }: Props) {
  const [tabella, setTabella] = useState<string[][]>([]);
  const [nomeFile, setNomeFile] = useState('');
  const [mappa, setMappa] = useState<Record<CampoMagazzino, number>>(MAPPA_VUOTA);
  const [esistenti, setEsistenti] = useState<ArticoloEsistente[]>([]);
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [lavoro, setLavoro] = useState(false);
  const [risultato, setRisultato] = useState<{ creati: number; pezzi: number; errori: string[] } | null>(null);
  const [errore, setErrore] = useState<string | null>(null);

  const intestazioni = tabella[0] ?? [];

  const scegliFile = async (file: File | undefined) => {
    if (!file) return;
    setErrore(null);
    setRisultato(null);
    setTabella([]);
    setNomeFile(file.name);
    try {
      const testo = decodifica(await file.arrayBuffer());
      const righe = leggiCsv(testo, rilevaSeparatore(testo));
      // riletti a ogni file: servono per non creare doppioni
      setEsistenti(await leggiTutte<ArticoloEsistente>('materiale', 'codice_articolo, marca, modello'));
      const prima = (righe[0] ?? []).map((h) => h.trim().toLowerCase());
      setMappa(Object.fromEntries(
        CAMPI_MAGAZZINO.map((c) => [c.chiave, prima.findIndex((h) => (c.alias as readonly string[]).includes(h))]),
      ) as Record<CampoMagazzino, number>);
      setTabella(righe);
    } catch (e) {
      setErrore(e instanceof Error ? e.message : 'Non riesco a leggere il file.');
    }
  };

  const pronto = tabella.length > 1 && mappa.tipologia >= 0 && mappa.anno >= 0;
  const anteprima = useMemo(
    () => (pronto ? preparaMagazzino(tabella.slice(1), mappa, tipologie, esistenti) : []),
    [pronto, tabella, mappa, tipologie, esistenti],
  );
  const nuovi = anteprima.filter((r) => r.stato === 'nuovo');
  const pezzi = nuovi.reduce((tot, r) => tot + r.quantita, 0);
  const nErrori = anteprima.filter((r) => r.stato === 'errore').length;

  const importa = async () => {
    setLavoro(true);
    let creati = 0;
    let caricati = 0;
    const errori: string[] = [];
    // una riga alla volta: l'inventario si importa una volta sola, meglio semplice che veloce
    for (const r of nuovi) {
      const art = r.articolo!;
      const { error } = await supabase.from('materiale').insert(art);
      if (error) { errori.push(`Riga ${r.numero}: ${error.message}`); continue; }
      if (r.quantita > 0) {
        const mov = await supabase.from('carico_scarico_magazzino').insert({
          carico_scarico: 'Carico',
          codice_articolo: art.codice_articolo,
          pezzi_nuovi: r.quantita,
          data_carico: data,
        });
        if (mov.error) {
          // senza il carico l'articolo si toglie, così ripetendo l'import la riga viene rifatta
          const via = await supabase.from('materiale').delete().eq('codice_articolo', art.codice_articolo);
          errori.push(`Riga ${r.numero}: ${mov.error.message}${via.error ? ` (articolo ${art.codice_articolo} creato senza quantità: registrala da Carico/Scarico)` : ''}`);
          continue;
        }
        caricati += r.quantita;
      }
      creati += 1;
    }
    setLavoro(false);
    setRisultato({ creati, pezzi: caricati, errori });
    onFatto();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-4 bg-blu-logo/50 overflow-y-auto overscroll-contain">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-2 sm:my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-blu-logo">Importa magazzino da CSV</h2>
          <button onClick={onClose} disabled={lavoro} aria-label="Chiudi" className="text-slate-400 hover:text-slate-700 transition disabled:opacity-40"><X className="w-5 h-5" /></button>
        </div>

        <div className="px-4 sm:px-6 py-5 space-y-5">
          {risultato ? (
            <>
              <div className="flex items-start gap-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
                <Check className="w-5 h-5 shrink-0 mt-0.5" />
                <p>Import terminato. Articoli creati: {risultato.creati}. Pezzi caricati: {risultato.pezzi}. Errori: {risultato.errori.length}.</p>
              </div>
              {risultato.errori.length > 0 && (
                <ul className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 space-y-1">
                  {risultato.errori.map((e) => <li key={e}>{e}</li>)}
                </ul>
              )}
            </>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                Una riga per articolo, con almeno <strong>Tipologia</strong> (scritta come in «Tipologie articoli») e{' '}
                <strong>Anno</strong> di fabbricazione. La <strong>Quantità</strong> viene registrata come carico.
                Corde, cordini e fettucce vogliono la lunghezza; ancoraggi il tipo; moschettoni forma e sicura.
                Gli articoli già in magazzino vengono saltati. Da Excel: «Salva con nome» → CSV.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-giallo-logo text-blu-logo text-sm font-semibold shadow-sm hover:brightness-95 transition cursor-pointer">
                  <FileUp className="w-4 h-4" />
                  Scegli file
                  <input type="file" accept=".csv,.txt,text/csv" className="hidden" onChange={(e) => { scegliFile(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
                <button type="button" onClick={scaricaModello} className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-blu-logo hover:bg-slate-100 transition">
                  <FileDown className="w-4 h-4" />
                  Scarica il modello
                </button>
                <span className="text-sm text-slate-500 truncate">{nomeFile || 'Nessun file scelto'}</span>
              </div>

              {tabella.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-blu-logo">Colonne del file</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CAMPI_MAGAZZINO.map((c) => (
                      <label key={c.chiave} className="flex items-center justify-between gap-3 text-sm text-slate-600">
                        <span>{c.etichetta}{c.obbligatorio && <span className="text-red-500"> *</span>}</span>
                        <select
                          value={mappa[c.chiave]}
                          onChange={(e) => setMappa((m) => ({ ...m, [c.chiave]: Number(e.target.value) }))}
                          className={`${selectClass} w-40 shrink-0`}
                        >
                          <option value={-1}>— non presente —</option>
                          {intestazioni.map((h, i) => <option key={i} value={i}>{h || `(colonna ${i + 1})`}</option>)}
                        </select>
                      </label>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    Data del carico
                    <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={selectClass} />
                  </label>
                </div>
              )}

              {pronto && (
                <div className="space-y-3">
                  <p className="text-sm text-slate-700">
                    <strong className="text-emerald-700">{nuovi.length}</strong> articoli da creare ({pezzi} pezzi),{' '}
                    <strong className="text-red-600">{nErrori}</strong> righe con errori (vengono saltate).
                  </p>
                  <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-slate-50">
                        <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                          <th className="px-3 py-2">Riga</th>
                          <th className="px-3 py-2">Articolo</th>
                          <th className="px-3 py-2">Esito</th>
                        </tr>
                      </thead>
                      <tbody>
                        {anteprima.map((r) => (
                          <tr key={r.numero} className="border-t border-slate-100">
                            <td className="px-3 py-1.5 text-slate-500">{r.numero}</td>
                            <td className="px-3 py-1.5 text-slate-800">{r.descrizione}</td>
                            <td className={`px-3 py-1.5 ${r.stato === 'errore' ? 'text-red-600' : r.stato === 'nuovo' ? 'text-emerald-700' : 'text-slate-500'}`}>
                              {r.stato === 'nuovo' ? `Crea ${r.articolo!.codice_articolo}, ${r.quantita} pezzi.` : r.messaggio}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tabella.length > 0 && !pronto && (
                <p className="text-sm text-red-600">Servono almeno una riga di dati e le colonne Tipologia e Anno.</p>
              )}
              {errore && <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errore}</div>}
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-100">
          <button onClick={onClose} disabled={lavoro} className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition disabled:opacity-50">
            {risultato ? 'Chiudi' : 'Annulla'}
          </button>
          {!risultato && (
            <button
              onClick={importa}
              disabled={nuovi.length === 0 || !data || lavoro}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-giallo-logo text-blu-logo text-sm font-semibold hover:brightness-95 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {lavoro && <Loader2 className="w-4 h-4 animate-spin" />}
              {nuovi.length > 0 ? `Importa ${nuovi.length} ${nuovi.length === 1 ? 'articolo' : 'articoli'}` : 'Importa'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
