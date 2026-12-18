import { Fragment, useCallback, useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronRight, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import PageLoader from '@/components/PageLoader';
import EsportaCsvButton from '@/components/EsportaCsvButton';
import type { CsvColumn } from '@/lib/csv';

interface Riga {
  id: number;
  quando: string;
  utente: string | null;
  tabella: string;
  azione: 'inserimento' | 'modifica' | 'eliminazione' | 'gestione_utenze';
  riga_id: string | null;
  riassunto: string | null;
  dettagli: Record<string, unknown> | null;
}

const DIMENSIONE_PAGINA = 100;

const TABELLE: Record<string, string> = {
  attivita: 'Attività',
  progetti: 'Progetti',
  uscite_di_progetto: 'Uscite di progetto',
  soci: 'Soci',
  soci_riservati: 'Dati riservati soci',
  soci_periodi_attivita: 'Periodi di attività soci',
  carico_scarico_magazzino: 'Carico/Scarico',
  materiale: 'Articoli',
  tipologia_materiale: 'Tipologie articoli',
  magazzinieri: 'Magazzinieri',
  dettaglio_trasferimento_attivita: 'Materiale su attività',
  dettaglio_trasferimento_progetti: 'Materiale su progetti',
  trasferimento_materiale_attivita: 'Trasferimenti attività',
  trasferimento_materiale_progetto: 'Trasferimenti progetti',
  pianificazione: 'Pianificazione',
  pianificazione_materiale: 'Materiale pianificato',
  configurazione_gruppo: 'Configurazione gruppo',
  configurazione_permessi: 'Permessi',
  utenze: 'Utenze e accessi',
};

const AZIONI: Record<Riga['azione'], { etichetta: string; classe: string }> = {
  inserimento: { etichetta: 'Inserimento', classe: 'bg-emerald-50 text-emerald-700' },
  modifica: { etichetta: 'Modifica', classe: 'bg-amber-50 text-amber-700' },
  eliminazione: { etichetta: 'Eliminazione', classe: 'bg-red-50 text-red-600' },
  gestione_utenze: { etichetta: 'Utenze', classe: 'bg-sky-50 text-sky-700' },
};

const inputClass =
  'px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blu-logo/30 focus:border-blu-logo/40 transition';

const fmtQuando = (s: string) =>
  new Date(s).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const fmtValore = (v: unknown): string => {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

function Dettagli({ riga }: { riga: Riga }) {
  const d = riga.dettagli;
  if (!d || Object.keys(d).length === 0) return <p className="text-slate-400">Nessun dettaglio.</p>;

  if (riga.azione === 'modifica') {
    return (
      <ul className="space-y-1">
        {Object.entries(d).map(([campo, v]) => {
          const cambio = v as { da?: unknown; a?: unknown };
          return (
            <li key={campo}>
              <span className="font-medium text-slate-700">{campo}</span>:{' '}
              <span className="text-red-600 line-through">{fmtValore(cambio.da)}</span>{' → '}
              <span className="text-emerald-700">{fmtValore(cambio.a)}</span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="space-y-1">
      {Object.entries(d).map(([campo, v]) => (
        <li key={campo}>
          <span className="font-medium text-slate-700">{campo}</span>: <span className="text-slate-600">{fmtValore(v)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function RegistroAttivita() {
  const [righe, setRighe] = useState<Riga[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [altre, setAltre] = useState(false);
  const [aperta, setAperta] = useState<number | null>(null);

  const [query, setQuery] = useState('');
  const [queryAttiva, setQueryAttiva] = useState('');
  const [tabella, setTabella] = useState('tutte');
  const [azione, setAzione] = useState('tutte');
  const [dal, setDal] = useState('');
  const [al, setAl] = useState('');

  // la ricerca parte poco dopo l'ultima lettera scritta
  useEffect(() => {
    const t = setTimeout(() => setQueryAttiva(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);

  const carica = useCallback(async (aggiungi: boolean, partenza: number) => {
    setLoading(true);
    setError(null);
    let q = supabase
      .from('registro_attivita')
      .select('id, quando, utente, tabella, azione, riga_id, riassunto, dettagli')
      .order('quando', { ascending: false })
      .order('id', { ascending: false })
      .range(partenza, partenza + DIMENSIONE_PAGINA - 1);
    if (tabella !== 'tutte') q = q.eq('tabella', tabella);
    if (azione !== 'tutte') q = q.eq('azione', azione);
    if (dal) q = q.gte('quando', `${dal}T00:00:00`);
    if (al) q = q.lte('quando', `${al}T23:59:59`);
    if (queryAttiva) {
      const t = queryAttiva.replace(/[%,()*\\]/g, ' ').trim();
      if (t) q = q.or(`riassunto.ilike.%${t}%,utente.ilike.%${t}%,tabella.ilike.%${t}%`);
    }
    const { data, error: err } = await q;
    setLoading(false);
    if (err) { setError(err.message); return; }
    const nuove = (data ?? []) as Riga[];
    setAltre(nuove.length === DIMENSIONE_PAGINA);
    setRighe((prec) => (aggiungi ? [...prec, ...nuove] : nuove));
  }, [tabella, azione, dal, al, queryAttiva]);

  useEffect(() => {
    setAperta(null);
    carica(false, 0);
  }, [carica]);

  const colonne: CsvColumn<Riga>[] = [
    { header: 'Data e ora', value: (r) => fmtQuando(r.quando) },
    { header: 'Utente', value: (r) => r.utente ?? '' },
    { header: 'Azione', value: (r) => AZIONI[r.azione]?.etichetta ?? r.azione },
    { header: 'Sezione', value: (r) => TABELLE[r.tabella] ?? r.tabella },
    { header: 'Riepilogo', value: (r) => r.riassunto ?? '' },
    { header: 'Dettagli', value: (r) => (r.dettagli ? JSON.stringify(r.dettagli) : '') },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-blu-logo">Registro attività</h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Chi ha inserito, modificato o eliminato cosa. Visibile solo agli admin, conservato per 2 anni. I dati personali dei soci
            non sono registrati, solo il fatto che siano stati toccati.
          </p>
        </div>
        <EsportaCsvButton righe={righe} colonne={colonne} nomePagina="registro_attivita" disabled={loading || !!error} />
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[12rem]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca per utente, sezione o contenuto…"
            className={`${inputClass} w-full pl-9`}
          />
        </div>
        <select value={tabella} onChange={(e) => setTabella(e.target.value)} className={inputClass}>
          <option value="tutte">Tutte le sezioni</option>
          {Object.entries(TABELLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={azione} onChange={(e) => setAzione(e.target.value)} className={inputClass}>
          <option value="tutte">Tutte le azioni</option>
          {Object.entries(AZIONI).map(([k, v]) => <option key={k} value={k}>{v.etichetta}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-sm text-slate-500">
          Dal <input type="date" value={dal} onChange={(e) => setDal(e.target.value)} className={inputClass} />
        </label>
        <label className="flex items-center gap-1.5 text-sm text-slate-500">
          Al <input type="date" value={al} onChange={(e) => setAl(e.target.value)} className={inputClass} />
        </label>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Errore nel caricamento</p>
            <p className="mt-0.5">{error}</p>
            <p className="mt-0.5 text-red-600">Se il registro non è stato ancora attivato, esegui su Supabase il file 007_registro_attivita.sql.</p>
          </div>
        </div>
      )}

      {loading && righe.length === 0 && <PageLoader text="Caricamento registro…" />}

      {!error && !(loading && righe.length === 0) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {righe.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm text-slate-400">Nessuna voce trovata.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-500 font-medium">
                    <th className="px-3 py-3 w-8"></th>
                    <th className="px-4 py-3 whitespace-nowrap">Data e ora</th>
                    <th className="px-4 py-3 whitespace-nowrap">Utente</th>
                    <th className="px-4 py-3 whitespace-nowrap">Azione</th>
                    <th className="px-4 py-3 whitespace-nowrap">Sezione</th>
                    <th className="px-4 py-3">Riepilogo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {righe.map((r) => {
                    const apertaQui = aperta === r.id;
                    return (
                      <Fragment key={r.id}>
                        <tr
                          onClick={() => setAperta(apertaQui ? null : r.id)}
                          className="hover:bg-giallo-sfondo/60 transition cursor-pointer"
                        >
                          <td className="px-3 py-3 text-slate-400">
                            {apertaQui ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-slate-600">{fmtQuando(r.quando)}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-slate-800">{r.utente ?? '—'}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-0.5 rounded-lg text-xs font-semibold ${AZIONI[r.azione]?.classe ?? ''}`}>
                              {AZIONI[r.azione]?.etichetta ?? r.azione}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-slate-600">{TABELLE[r.tabella] ?? r.tabella}</td>
                          <td className="px-4 py-3 text-slate-800">{r.riassunto ?? '—'}</td>
                        </tr>
                        {apertaQui && (
                          <tr className="bg-slate-50/70">
                            <td></td>
                            <td colSpan={5} className="px-4 py-3 text-xs break-words">
                              <Dettagli riga={r} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {altre && (
            <div className="border-t border-slate-100 p-3 text-center">
              <button
                onClick={() => carica(true, righe.length)}
                disabled={loading}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-blu-logo hover:bg-giallo-sfondo disabled:opacity-50 transition"
              >
                {loading ? 'Caricamento…' : 'Carica altre voci'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
