import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import EsportaCsvButton from '@/components/EsportaCsvButton';
import MaterialeInGiro from '@/components/MaterialeInGiro';
import type { CsvColumn } from '@/lib/csv';

interface Riga {
  origine: 'Attività' | 'Uscita di progetto';
  anno: number | null;
  tipo: string | null;
  soci_partecipanti: string[] | string | null;
}

interface Articolo {
  codice_tipologia: string | null;
  giacenza: number | null;
  in_giro: number | null;
  disponibilita: number | null;
  rottamato: boolean | null;
}

const PAGINA = 1000;
const RIGHE_COMPATTE = 15;
const BG_ATT = 'bg-giallo-sfondo';
const BG_USC = 'bg-blu-sfondo';
const BORDO_BARRA = 'border border-blu-logo/30 overflow-hidden';

const selectClass =
  'px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blu-logo/30 focus:border-blu-logo/40 transition cursor-pointer';

const chiaveNome = (s: string) => s.trim().toLowerCase();

/* Elenco partecipanti: arriva come array o come testo "{...}" di Postgres, con i nomi che contengono la virgola */
const partecipantiRiga = (r: Riga): string[] => {
  if (!r.soci_partecipanti) return [];
  if (Array.isArray(r.soci_partecipanti)) {
    return r.soci_partecipanti.map((p) => (p ?? '').trim()).filter((p) => p !== '');
  }
  const s = r.soci_partecipanti.trim().replace(/^\{/, '').replace(/\}$/, '');
  if (!s) return [];
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') { inQ = !inQ; continue; }
    if (c === ',' && !inQ) { out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  out.push(cur.trim());
  return out.filter((p) => p !== '');
};

function Riquadro({ titolo, nota, azioni, children }: { titolo: string; nota?: string; azioni?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-blu-logo">{titolo}</h3>
          {nota && <p className="text-xs text-slate-500 mt-0.5">{nota}</p>}
        </div>
        {azioni && <div className="flex flex-wrap items-center gap-2">{azioni}</div>}
      </div>
      {children}
    </section>
  );
}

function Barra({ valore, massimo, classe }: { valore: number; massimo: number; classe: string }) {
  const larghezza = massimo > 0 ? Math.max((valore / massimo) * 100, valore > 0 ? 2 : 0) : 0;
  return (
    <div className={`h-4 rounded-md bg-slate-50 ${BORDO_BARRA}`}>
      <div className={`h-full ${classe}`} style={{ width: `${larghezza}%` }} />
    </div>
  );
}

export default function Statistiche() {
  const [righe, setRighe] = useState<Riga[]>([]);
  const [articoli, setArticoli] = useState<Articolo[]>([]);
  const [tipologie, setTipologie] = useState<Map<string, string>>(new Map());
  const [societichette, setSociEtichette] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [errore, setErrore] = useState<string | null>(null);

  const [annoTipi, setAnnoTipi] = useState('tutti');
  const [annoPresenze, setAnnoPresenze] = useState('tutti');
  const [soloSoci, setSoloSoci] = useState(true);
  const [presenzeEspanse, setPresenzeEspanse] = useState(false);

  useEffect(() => {
    let attivo = true;
    const carica = async () => {
      setLoading(true);
      setErrore(null);
      try {
        const tutte: Riga[] = [];
        for (let from = 0; ; from += PAGINA) {
          const { data, error } = await supabase
            .from('attivita_unificate')
            .select('origine, anno, tipo, soci_partecipanti')
            .range(from, from + PAGINA - 1);
          if (error) throw new Error(error.message);
          const pag = (data ?? []) as Riga[];
          tutte.push(...pag);
          if (pag.length < PAGINA) break;
        }
        const arts: Articolo[] = [];
        for (let from = 0; ; from += PAGINA) {
          const { data, error } = await supabase
            .from('materiale_v')
            .select('codice_tipologia, giacenza, in_giro, disponibilita, rottamato')
            .range(from, from + PAGINA - 1);
          if (error) throw new Error(error.message);
          const pag = (data ?? []) as Articolo[];
          arts.push(...pag);
          if (pag.length < PAGINA) break;
        }
        const [tipRes, sociRes] = await Promise.all([
          supabase.from('tipologia_materiale').select('codice_tipologia, tipologia'),
          supabase.from('soci').select('label_socio').limit(10000),
        ]);
        if (!attivo) return;
        setRighe(tutte);
        setArticoli(arts);
        setTipologie(new Map(((tipRes.data ?? []) as { codice_tipologia: string; tipologia: string }[]).map((t) => [t.codice_tipologia, t.tipologia])));
        setSociEtichette(new Set(((sociRes.data ?? []) as { label_socio: string | null }[]).map((s) => chiaveNome(s.label_socio ?? ''))));
      } catch (e) {
        if (attivo) setErrore(e instanceof Error ? e.message : 'Errore nel caricamento delle statistiche.');
      } finally {
        if (attivo) setLoading(false);
      }
    };
    carica();
    return () => { attivo = false; };
  }, []);

  const anni = useMemo(() => {
    const s = new Set<number>();
    for (const r of righe) if (r.anno != null) s.add(Number(r.anno));
    return Array.from(s).sort((a, b) => b - a);
  }, [righe]);

  /* 1. Uscite per anno */
  const perAnno = useMemo(() => {
    const m = new Map<number, { attivita: number; uscite: number }>();
    for (const r of righe) {
      if (r.anno == null) continue;
      const a = Number(r.anno);
      const v = m.get(a) ?? { attivita: 0, uscite: 0 };
      if (r.origine === 'Uscita di progetto') v.uscite += 1; else v.attivita += 1;
      m.set(a, v);
    }
    return Array.from(m.entries())
      .map(([anno, v]) => ({ anno, ...v, totale: v.attivita + v.uscite }))
      .sort((a, b) => b.anno - a.anno);
  }, [righe]);
  const massimoAnno = Math.max(0, ...perAnno.map((a) => a.totale));

  /* 2. Attività per tipo */
  const perTipo = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of righe) {
      if (annoTipi !== 'tutti' && String(r.anno) !== annoTipi) continue;
      const t = (r.tipo ?? '').trim() || 'Non indicato';
      m.set(t, (m.get(t) ?? 0) + 1);
    }
    return Array.from(m.entries())
      .map(([tipo, n]) => ({ tipo, n }))
      .sort((a, b) => b.n - a.n || a.tipo.localeCompare(b.tipo, 'it'));
  }, [righe, annoTipi]);
  const massimoTipo = Math.max(0, ...perTipo.map((t) => t.n));

  /* 3. Presenze per socio */
  const presenze = useMemo(() => {
    const m = new Map<string, { forme: Map<string, number>; attivita: number; uscite: number }>();
    for (const r of righe) {
      if (annoPresenze !== 'tutti' && String(r.anno) !== annoPresenze) continue;
      const contate = new Set<string>();
      for (const nome of partecipantiRiga(r)) {
        const k = chiaveNome(nome);
        if (!k || contate.has(k)) continue;
        contate.add(k);
        const v = m.get(k) ?? { forme: new Map<string, number>(), attivita: 0, uscite: 0 };
        v.forme.set(nome, (v.forme.get(nome) ?? 0) + 1);
        if (r.origine === 'Uscita di progetto') v.uscite += 1; else v.attivita += 1;
        m.set(k, v);
      }
    }
    return Array.from(m.entries())
      .map(([chiave, v]) => {
        let forma = '';
        let max = -1;
        for (const [f, n] of v.forme.entries()) {
          if (n > max || (n === max && f.localeCompare(forma, 'it') < 0)) { forma = f; max = n; }
        }
        return { chiave, partecipante: forma, socio: societichette.has(chiave), attivita: v.attivita, uscite: v.uscite, totale: v.attivita + v.uscite };
      })
      .filter((p) => !soloSoci || p.socio)
      .sort((a, b) => b.totale - a.totale || a.partecipante.localeCompare(b.partecipante, 'it'));
  }, [righe, annoPresenze, soloSoci, societichette]);
  const massimoPresenze = Math.max(0, ...presenze.map((p) => p.totale));

  /* 4. Magazzino per tipologia (esclusi gli articoli rottamati) */
  const perTipologia = useMemo(() => {
    const m = new Map<string, { articoli: number; giacenza: number; inGiro: number; disponibili: number }>();
    for (const a of articoli) {
      if (a.rottamato) continue;
      const nome = (a.codice_tipologia && tipologie.get(a.codice_tipologia)) || 'Senza tipologia';
      const v = m.get(nome) ?? { articoli: 0, giacenza: 0, inGiro: 0, disponibili: 0 };
      v.articoli += 1;
      v.giacenza += a.giacenza ?? 0;
      v.inGiro += a.in_giro ?? 0;
      v.disponibili += a.disponibilita ?? 0;
      m.set(nome, v);
    }
    return Array.from(m.entries())
      .map(([tipologia, v]) => ({ tipologia, ...v }))
      .sort((a, b) => a.tipologia.localeCompare(b.tipologia, 'it'));
  }, [articoli, tipologie]);

  const colonneAnno: CsvColumn<(typeof perAnno)[number]>[] = [
    { header: 'Anno', value: (r) => r.anno },
    { header: 'Attività', value: (r) => r.attivita },
    { header: 'Uscite di progetto', value: (r) => r.uscite },
    { header: 'Totale', value: (r) => r.totale },
  ];
  const colonneTipo: CsvColumn<(typeof perTipo)[number]>[] = [
    { header: 'Tipo', value: (r) => r.tipo },
    { header: 'Numero', value: (r) => r.n },
  ];
  const colonnePresenze: CsvColumn<(typeof presenze)[number]>[] = [
    { header: 'Partecipante', value: (r) => r.partecipante },
    { header: 'Socio', value: (r) => (r.socio ? 'Sì' : 'Ospite') },
    { header: 'Attività', value: (r) => r.attivita },
    { header: 'Uscite di progetto', value: (r) => r.uscite },
    { header: 'Totale', value: (r) => r.totale },
  ];
  const colonneMagazzino: CsvColumn<(typeof perTipologia)[number]>[] = [
    { header: 'Tipologia', value: (r) => r.tipologia },
    { header: 'Articoli', value: (r) => r.articoli },
    { header: 'Giacenza', value: (r) => r.giacenza },
    { header: 'In giro', value: (r) => r.inGiro },
    { header: 'Disponibili', value: (r) => r.disponibili },
  ];

  const selectAnno = (valore: string, set: (v: string) => void) => (
    <select value={valore} onChange={(e) => set(e.target.value)} className={selectClass}>
      <option value="tutti">Tutti gli anni</option>
      {anni.map((a) => <option key={a} value={String(a)}>{a}</option>)}
    </select>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-7 h-7 animate-spin text-blu-logo" />
      </div>
    );
  }
  if (errore) {
    return (
      <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
        Errore nel caricamento delle statistiche: {errore}
      </p>
    );
  }

  const presenzeVisibili = presenzeEspanse ? presenze : presenze.slice(0, RIGHE_COMPATTE);

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-blu-logo flex items-center gap-2">
          <BarChart3 className="w-5 h-5" />
          Statistiche
        </h3>
        <p className="text-sm text-slate-500 mt-0.5">Panoramica su tutti gli anni. Per il dettaglio di un anno usa la Panoramica.</p>
      </div>

      <Riquadro
        titolo="Uscite per anno"
        nota="Attività singole e uscite di progetto."
        azioni={<EsportaCsvButton righe={perAnno} colonne={colonneAnno} nomePagina="statistiche_per_anno" />}
      >
        {perAnno.length === 0 ? (
          <p className="text-sm text-slate-500">Nessuna attività registrata.</p>
        ) : (
          <>
            <div className="flex gap-4 text-xs text-slate-600 mb-3">
              <span className="flex items-center gap-1.5"><span className={`inline-block w-3 h-3 rounded ${BG_ATT} border border-blu-logo/30`} /> Attività</span>
              <span className="flex items-center gap-1.5"><span className={`inline-block w-3 h-3 rounded ${BG_USC} border border-blu-logo/30`} /> Uscite di progetto</span>
            </div>
            <div className="space-y-2">
              {perAnno.map((a) => (
                <div key={a.anno} className="flex items-center gap-3 text-sm">
                  <span className="w-12 shrink-0 font-medium text-blu-logo">{a.anno}</span>
                  <div className={`flex-1 h-5 rounded-md bg-slate-50 flex ${BORDO_BARRA}`}>
                    <div className={`h-full ${BG_ATT}`} style={{ width: `${massimoAnno ? (a.attivita / massimoAnno) * 100 : 0}%` }} title={`Attività: ${a.attivita}`} />
                    <div className={`h-full ${BG_USC}`} style={{ width: `${massimoAnno ? (a.uscite / massimoAnno) * 100 : 0}%` }} title={`Uscite di progetto: ${a.uscite}`} />
                  </div>
                  <span className="w-28 shrink-0 text-right text-slate-700">
                    <strong>{a.totale}</strong>
                    <span className="text-xs text-slate-500"> ({a.attivita} + {a.uscite})</span>
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </Riquadro>

      <Riquadro
        titolo="Attività per tipo"
        azioni={
          <>
            {selectAnno(annoTipi, setAnnoTipi)}
            <EsportaCsvButton righe={perTipo} colonne={colonneTipo} nomePagina="statistiche_per_tipo" />
          </>
        }
      >
        {perTipo.length === 0 ? (
          <p className="text-sm text-slate-500">Nessuna attività nel periodo scelto.</p>
        ) : (
          <div className="space-y-2">
            {perTipo.map((t) => (
              <div key={t.tipo} className="flex items-center gap-3 text-sm">
                <span className="w-44 shrink-0 text-slate-700 truncate" title={t.tipo}>{t.tipo}</span>
                <div className="flex-1"><Barra valore={t.n} massimo={massimoTipo} classe={BG_ATT} /></div>
                <span className="w-10 shrink-0 text-right font-semibold text-blu-logo">{t.n}</span>
              </div>
            ))}
          </div>
        )}
      </Riquadro>

      <Riquadro
        titolo="Presenze per socio"
        nota="Quante volte ogni persona risulta tra i partecipanti, tra attività e uscite di progetto."
        azioni={
          <>
            {selectAnno(annoPresenze, setAnnoPresenze)}
            <label className="flex items-center gap-1.5 text-sm text-slate-600 cursor-pointer">
              <input type="checkbox" checked={soloSoci} onChange={(e) => setSoloSoci(e.target.checked)} />
              Solo soci
            </label>
            <EsportaCsvButton righe={presenze} colonne={colonnePresenze} nomePagina="statistiche_presenze" />
          </>
        }
      >
        {presenze.length === 0 ? (
          <p className="text-sm text-slate-500">Nessuna presenza nel periodo scelto.</p>
        ) : (
          <>
            <div className="space-y-2">
              {presenzeVisibili.map((p) => (
                <div key={p.chiave} className="flex items-center gap-3 text-sm">
                  <span className="w-44 shrink-0 text-slate-700 truncate" title={p.partecipante}>
                    {p.partecipante}
                    {!p.socio && <span className="text-xs text-slate-400"> (ospite)</span>}
                  </span>
                  <div className="flex-1"><Barra valore={p.totale} massimo={massimoPresenze} classe={BG_USC} /></div>
                  <span className="w-24 shrink-0 text-right text-slate-700">
                    <strong>{p.totale}</strong>
                    <span className="text-xs text-slate-500"> ({p.attivita} + {p.uscite})</span>
                  </span>
                </div>
              ))}
            </div>
            {presenze.length > RIGHE_COMPATTE && (
              <button
                onClick={() => setPresenzeEspanse((v) => !v)}
                className="mt-3 text-sm font-semibold text-blu-logo hover:underline"
              >
                {presenzeEspanse ? 'Mostra meno' : `Mostra tutti (${presenze.length})`}
              </button>
            )}
          </>
        )}
      </Riquadro>

      <Riquadro
        titolo="Magazzino per tipologia"
        nota="Articoli non rottamati: giacenza, quanti sono in giro e quanti disponibili."
        azioni={<EsportaCsvButton righe={perTipologia} colonne={colonneMagazzino} nomePagina="statistiche_magazzino" />}
      >
        {perTipologia.length === 0 ? (
          <p className="text-sm text-slate-500">Nessun articolo in magazzino.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
                  <th className="py-2 pr-4 font-semibold">Tipologia</th>
                  <th className="py-2 pr-4 font-semibold text-right">Articoli</th>
                  <th className="py-2 pr-4 font-semibold text-right">Giacenza</th>
                  <th className="py-2 pr-4 font-semibold text-right">In giro</th>
                  <th className="py-2 font-semibold text-right">Disponibili</th>
                </tr>
              </thead>
              <tbody>
                {perTipologia.map((t) => (
                  <tr key={t.tipologia} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="py-2 pr-4 text-blu-logo font-medium">{t.tipologia}</td>
                    <td className="py-2 pr-4 text-right text-slate-700">{t.articoli}</td>
                    <td className="py-2 pr-4 text-right text-slate-700">{t.giacenza}</td>
                    <td className="py-2 pr-4 text-right text-slate-700">{t.inGiro}</td>
                    <td className="py-2 text-right font-semibold text-slate-800">{t.disponibili}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Riquadro>

      <MaterialeInGiro />
    </div>
  );
}
