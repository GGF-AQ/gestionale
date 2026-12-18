import { useMemo, useState } from 'react';
import { AlertCircle, Check, FileUp, Loader2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { leggiCsv, rilevaSeparatore, type SeparatoreCsv } from '@/lib/csv';
import { selectClass } from '@/lib/ui';
import type { SocioConRiservati, SocioRiservato } from '@/lib/types';

type Campo = 'cognome' | 'nome' | 'anno' | 'attivo' | 'email' | 'telefono' | 'nascita';

const CAMPI: { chiave: Campo; etichetta: string; obbligatorio?: boolean; alias: string[] }[] = [
  { chiave: 'cognome', etichetta: 'Cognome', obbligatorio: true, alias: ['cognome'] },
  { chiave: 'nome', etichetta: 'Nome', obbligatorio: true, alias: ['nome'] },
  { chiave: 'anno', etichetta: 'Anno di associazione', alias: ['anno di associazione', 'anno associazione', 'anno'] },
  { chiave: 'attivo', etichetta: 'Attivo', alias: ['attivo', 'attiva'] },
  { chiave: 'email', etichetta: 'Email', alias: ['email', 'e-mail', 'mail', 'posta elettronica'] },
  { chiave: 'telefono', etichetta: 'Telefono', alias: ['telefono', 'cellulare', 'numero di telefono', 'numero telefono', 'tel'] },
  { chiave: 'nascita', etichetta: 'Data di nascita', alias: ['data di nascita', 'nascita', 'data nascita'] },
];

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

const MAPPA_VUOTA = Object.fromEntries(CAMPI.map((c) => [c.chiave, -1])) as Record<Campo, number>;

type Stato = 'nuovo' | 'aggiorna' | 'invariato' | 'errore';

interface RigaAnteprima {
  numero: number;
  stato: Stato;
  messaggio: string;
  cognome: string;
  nome: string;
  anno: number | null | undefined; // undefined = colonna non usata / cella vuota
  attivo: boolean | undefined;
  email: string;
  telefono: string;
  nascita: string; // formato AAAA-MM-GG, oppure vuoto
  esistente: SocioConRiservati | null;
}

interface Props {
  soci: SocioConRiservati[];
  onClose: () => void;
  onFatto: () => void;
}

const riservatoDi = (s: SocioConRiservati): SocioRiservato | null => {
  const r = s.soci_riservati;
  if (!r) return null;
  return Array.isArray(r) ? (r[0] ?? null) : r;
};

const leggiAttivo = (v: string): boolean | undefined => {
  const t = norm(v);
  if (!t) return undefined;
  if (['si', 'sì', 's', 'x', '1', 'true', 'vero', 'yes', 'y'].includes(t)) return true;
  if (['no', 'n', '0', 'false', 'falso'].includes(t)) return false;
  return undefined;
};

const leggiData = (v: string): string | null => {
  const t = v.trim();
  if (!t) return '';
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let y: number, mo: number, d: number;
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; } else {
    m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (!m) return null;
    d = +m[1]; mo = +m[2]; y = +m[3];
  }
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

export default function ImportaSociCsv({ soci, onClose, onFatto }: Props) {
  const [testo, setTesto] = useState<string | null>(null);
  const [nomeFile, setNomeFile] = useState('');
  const [codifica, setCodifica] = useState<'utf-8' | 'windows-1252'>('utf-8');
  const [fileGrezzo, setFileGrezzo] = useState<File | null>(null);
  const [separatore, setSeparatore] = useState<'auto' | SeparatoreCsv>('auto');
  const [mappa, setMappa] = useState<Record<Campo, number>>(MAPPA_VUOTA);
  const [lavoro, setLavoro] = useState(false);
  const [risultato, setRisultato] = useState<{ nuovi: number; aggiornati: number; errori: { numero: number; messaggio: string }[] } | null>(null);
  const [errore, setErrore] = useState<string | null>(null);

  const sepEffettivo: SeparatoreCsv = separatore === 'auto' ? (testo ? rilevaSeparatore(testo) : ';') : separatore;
  const tabella = useMemo(() => (testo ? leggiCsv(testo, sepEffettivo) : []), [testo, sepEffettivo]);
  const intestazioni = tabella[0] ?? [];
  const dati = useMemo(() => tabella.slice(1), [tabella]);

  const caricaFile = (file: File, enc: 'utf-8' | 'windows-1252') => {
    const lettore = new FileReader();
    lettore.onload = () => {
      const t = String(lettore.result ?? '');
      setTesto(t);
      setRisultato(null);
      setErrore(null);
      // collega in automatico le colonne con lo stesso nome
      const sep = separatore === 'auto' ? rilevaSeparatore(t) : separatore;
      const prima = leggiCsv(t, sep)[0] ?? [];
      setMappa(Object.fromEntries(
        CAMPI.map((c) => [c.chiave, prima.findIndex((h) => c.alias.includes(norm(h)))]),
      ) as Record<Campo, number>);
    };
    lettore.onerror = () => setErrore('Non riesco a leggere il file.');
    lettore.readAsText(file, enc);
  };

  const scegliFile = (file: File | undefined) => {
    if (!file) return;
    setNomeFile(file.name);
    setFileGrezzo(file);
    caricaFile(file, codifica);
  };

  const cambiaCodifica = (enc: 'utf-8' | 'windows-1252') => {
    setCodifica(enc);
    if (fileGrezzo) caricaFile(fileGrezzo, enc);
  };

  const anteprima = useMemo<RigaAnteprima[]>(() => {
    if (!testo || mappa.cognome < 0 || mappa.nome < 0) return [];
    const cella = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');

    const perEmail = new Map<string, SocioConRiservati>();
    const perNome = new Map<string, SocioConRiservati[]>();
    for (const s of soci) {
      const em = riservatoDi(s)?.email;
      if (em) perEmail.set(norm(em), s);
      const k = `${norm(s.cognome ?? '')}|${norm(s.nome ?? '')}`;
      perNome.set(k, [...(perNome.get(k) ?? []), s]);
    }

    const viste = new Set<string>();
    return dati.map((r, idx) => {
      const numero = idx + 2; // numero di riga nel file (intestazione = 1)
      const cognome = cella(r, mappa.cognome);
      const nome = cella(r, mappa.nome);
      const email = cella(r, mappa.email);
      const telefono = cella(r, mappa.telefono);
      const annoTxt = cella(r, mappa.anno);
      const attivoTxt = cella(r, mappa.attivo);
      const nascitaTxt = cella(r, mappa.nascita);

      const base: RigaAnteprima = {
        numero, stato: 'nuovo', messaggio: '', cognome, nome,
        anno: undefined, attivo: undefined, email, telefono, nascita: '', esistente: null,
      };
      const errorea = (messaggio: string): RigaAnteprima => ({ ...base, stato: 'errore', messaggio });

      if (!cognome || !nome) return errorea('Cognome e nome sono obbligatori.');
      if (annoTxt) {
        const a = Number(annoTxt);
        if (!Number.isInteger(a) || a < 1950) return errorea("L'anno di associazione deve essere un numero intero di almeno 1950.");
        base.anno = a;
      }
      if (attivoTxt) {
        const a = leggiAttivo(attivoTxt);
        if (a === undefined) return errorea('Il campo Attivo deve essere Sì o No.');
        base.attivo = a;
      }
      if (nascitaTxt) {
        const d = leggiData(nascitaTxt);
        if (!d) return errorea('Data di nascita non valida (usa gg/mm/aaaa).');
        base.nascita = d;
      }
      if (email && !/^\S+@\S+\.\S+$/.test(email)) return errorea('Email non valida.');

      const chiaveFile = email ? `e:${norm(email)}` : `n:${norm(cognome)}|${norm(nome)}`;
      if (viste.has(chiaveFile)) return errorea('Doppione nel file: la riga precedente ha già lo stesso socio.');
      viste.add(chiaveFile);

      let esistente: SocioConRiservati | null = email ? perEmail.get(norm(email)) ?? null : null;
      if (!esistente) {
        const candidati = perNome.get(`${norm(cognome)}|${norm(nome)}`) ?? [];
        if (candidati.length > 1) return errorea('Più soci con lo stesso nome e cognome: usa l\'email per distinguerli.');
        esistente = candidati[0] ?? null;
      }
      if (!esistente) return { ...base, stato: 'nuovo', messaggio: 'Verrà creato.' };

      const ris = riservatoDi(esistente);
      const cambi: string[] = [];
      if (base.anno !== undefined && base.anno !== esistente.anno_di_associazione) cambi.push('anno');
      if (base.attivo !== undefined && base.attivo !== esistente.attivo) cambi.push('attivo');
      if (email && email !== (ris?.email ?? '')) cambi.push('email');
      if (telefono && telefono !== (ris?.numero_telefono ?? '')) cambi.push('telefono');
      if (base.nascita && base.nascita !== (ris?.data_di_nascita ?? '')) cambi.push('data di nascita');
      if (cambi.length === 0) return { ...base, esistente, stato: 'invariato', messaggio: 'Già presente, niente da cambiare.' };
      return { ...base, esistente, stato: 'aggiorna', messaggio: `Aggiorna: ${cambi.join(', ')}.` };
    });
  }, [testo, dati, mappa, soci]);

  const conteggi = useMemo(() => ({
    nuovi: anteprima.filter((r) => r.stato === 'nuovo').length,
    aggiorna: anteprima.filter((r) => r.stato === 'aggiorna').length,
    invariati: anteprima.filter((r) => r.stato === 'invariato').length,
    errori: anteprima.filter((r) => r.stato === 'errore').length,
  }), [anteprima]);

  const importa = async () => {
    setLavoro(true);
    setErrore(null);
    let nuovi = 0;
    let aggiornati = 0;
    const errori: { numero: number; messaggio: string }[] = [];

    const elabora = async (r: RigaAnteprima) => {
      let idSocio: number;
      if (r.stato === 'nuovo') {
        const anno = r.anno ?? null;
        const { data, error } = await supabase
          .from('soci')
          .insert({
            cognome: r.cognome,
            nome: r.nome,
            anno_di_associazione: anno,
            // un socio senza anno di associazione parte non attivo, come nel modulo "Nuovo socio"
            attivo: anno == null ? false : (r.attivo ?? true),
          })
          .select('id_socio')
          .single();
        if (error || !data) throw new Error(error?.message ?? 'Inserimento non riuscito.');
        idSocio = (data as { id_socio: number }).id_socio;
      } else {
        const es = r.esistente!;
        idSocio = es.id_socio;
        const modifiche: Record<string, unknown> = {};
        if (r.anno !== undefined && r.anno !== es.anno_di_associazione) modifiche.anno_di_associazione = r.anno;
        if (r.attivo !== undefined && r.attivo !== es.attivo) modifiche.attivo = r.attivo;
        if (Object.keys(modifiche).length > 0) {
          const { error } = await supabase.from('soci').update(modifiche).eq('id_socio', idSocio);
          if (error) throw new Error(error.message);
        }
      }

      // dati riservati: si scrive solo quello che il file contiene, il resto resta com'è
      if (r.email || r.telefono || r.nascita) {
        const ris = r.esistente ? riservatoDi(r.esistente) : null;
        const { error } = await supabase.from('soci_riservati').upsert({
          id_socio: idSocio,
          email: r.email || ris?.email || null,
          numero_telefono: r.telefono || ris?.numero_telefono || null,
          data_di_nascita: r.nascita || ris?.data_di_nascita || null,
        });
        if (error) throw new Error(error.message);
      }
    };

    // a gruppi di 8 righe alla volta: molto più veloce di una alla volta, ma senza sommergere il server
    const daFare = anteprima.filter((r) => r.stato === 'nuovo' || r.stato === 'aggiorna');
    for (let i = 0; i < daFare.length; i += 8) {
      const esiti = await Promise.all(
        daFare.slice(i, i + 8).map((r) =>
          elabora(r).then(
            () => ({ r, errore: null as string | null }),
            (e: unknown) => ({ r, errore: e instanceof Error ? e.message : 'Errore sconosciuto.' }),
          ),
        ),
      );
      for (const { r, errore: msg } of esiti) {
        if (msg) errori.push({ numero: r.numero, messaggio: msg });
        else if (r.stato === 'nuovo') nuovi += 1;
        else aggiornati += 1;
      }
    }
    setLavoro(false);
    setRisultato({ nuovi, aggiornati, errori });
    onFatto();
  };

  const colonnaOpzioni = (
    <>
      <option value={-1}>— non presente —</option>
      {intestazioni.map((h, i) => <option key={i} value={i}>{h || `(colonna ${i + 1})`}</option>)}
    </>
  );

  const pronto = !!testo && mappa.cognome >= 0 && mappa.nome >= 0;
  const daFare = conteggi.nuovi + conteggi.aggiorna;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-4 bg-blu-logo/50 overflow-y-auto overscroll-contain">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-2 sm:my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-blu-logo">Importa soci da CSV</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 transition"><X className="w-5 h-5" /></button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {risultato ? (
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
                <Check className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Import terminato.</p>
                  <p className="mt-0.5">Creati: {risultato.nuovi}. Aggiornati: {risultato.aggiornati}. Errori: {risultato.errori.length}.</p>
                </div>
              </div>
              {risultato.errori.length > 0 && (
                <ul className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 space-y-1">
                  {risultato.errori.map((e) => <li key={e.numero}>Riga {e.numero}: {e.messaggio}</li>)}
                </ul>
              )}
            </div>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                Scegli un file CSV con almeno <strong>Cognome</strong> e <strong>Nome</strong>. Gli altri campi sono facoltativi:
                anno di associazione, attivo, email, telefono, data di nascita. Chi esiste già (stessa email, oppure stesso
                cognome e nome) viene <strong>aggiornato</strong> solo nei campi che il file contiene; le celle vuote non
                cancellano niente.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-giallo-logo text-blu-logo text-sm font-semibold shadow-sm hover:brightness-95 transition cursor-pointer">
                  <FileUp className="w-4 h-4" />
                  Scegli file
                  <input type="file" accept=".csv,.txt,text/csv" className="hidden" onChange={(e) => scegliFile(e.target.files?.[0])} />
                </label>
                <span className="text-sm text-slate-500 truncate">{nomeFile || 'Nessun file scelto'}</span>
              </div>

              <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                <label className="flex items-center gap-2">
                  Separatore
                  <select
                    value={separatore}
                    onChange={(e) => setSeparatore(e.target.value as 'auto' | SeparatoreCsv)}
                    className={selectClass}
                  >
                    <option value="auto">Automatico{testo ? ` (${sepEffettivo === '\t' ? 'tab' : sepEffettivo})` : ''}</option>
                    <option value=";">Punto e virgola ( ; )</option>
                    <option value=",">Virgola ( , )</option>
                    <option value={'\t'}>Tabulazione</option>
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  Codifica
                  <select value={codifica} onChange={(e) => cambiaCodifica(e.target.value as 'utf-8' | 'windows-1252')} className={selectClass}>
                    <option value="utf-8">UTF-8 (consigliata)</option>
                    <option value="windows-1252">Windows / Excel vecchio</option>
                  </select>
                </label>
              </div>

              {testo && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-blu-logo">Colonne del file</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CAMPI.map((c) => (
                      <label key={c.chiave} className="flex items-center justify-between gap-3 text-sm text-slate-600">
                        <span>{c.etichetta}{c.obbligatorio && <span className="text-red-500"> *</span>}</span>
                        <select
                          value={mappa[c.chiave]}
                          onChange={(e) => setMappa((m) => ({ ...m, [c.chiave]: Number(e.target.value) }))}
                          className={`${selectClass} w-48`}
                        >
                          {colonnaOpzioni}
                        </select>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {testo && !pronto && (
                <div className="flex items-start gap-3 rounded-xl bg-giallo-sfondo border border-giallo-logo px-4 py-3 text-sm text-blu-logo">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p>Scegli le colonne di Cognome e Nome. Se i nomi delle colonne sono strani, controlla anche il separatore e la codifica.</p>
                </div>
              )}

              {pronto && (
                <div className="space-y-3">
                  <p className="text-sm text-slate-700">
                    <strong>{dati.length}</strong> righe nel file: <strong className="text-emerald-700">{conteggi.nuovi}</strong> nuovi,{' '}
                    <strong className="text-amber-700">{conteggi.aggiorna}</strong> da aggiornare,{' '}
                    <strong>{conteggi.invariati}</strong> invariati, <strong className="text-red-600">{conteggi.errori}</strong> con errori
                    (le righe con errori vengono saltate).
                  </p>
                  <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-slate-50">
                        <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                          <th className="px-3 py-2">Riga</th>
                          <th className="px-3 py-2">Socio</th>
                          <th className="px-3 py-2">Esito</th>
                        </tr>
                      </thead>
                      <tbody>
                        {anteprima.map((r) => (
                          <tr key={r.numero} className="border-t border-slate-100">
                            <td className="px-3 py-1.5 text-slate-500">{r.numero}</td>
                            <td className="px-3 py-1.5 text-slate-800">{[r.cognome, r.nome].filter(Boolean).join(', ') || '—'}</td>
                            <td
                              className={`px-3 py-1.5 ${
                                r.stato === 'errore' ? 'text-red-600' : r.stato === 'nuovo' ? 'text-emerald-700' : r.stato === 'aggiorna' ? 'text-amber-700' : 'text-slate-500'
                              }`}
                            >
                              {r.messaggio}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {errore && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errore}</div>
              )}
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-100">
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition">
            {risultato ? 'Chiudi' : 'Annulla'}
          </button>
          {!risultato && (
            <button
              onClick={importa}
              disabled={!pronto || daFare === 0 || lavoro}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-giallo-logo text-blu-logo text-sm font-semibold hover:brightness-95 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {lavoro && <Loader2 className="w-4 h-4 animate-spin" />}
              {daFare > 0 ? `Importa ${daFare} ${daFare === 1 ? 'socio' : 'soci'}` : 'Importa'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
