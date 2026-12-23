/* Codice articolo e lettura delle righe per l'import del magazzino (solo csv.ts, con estensione: provabile con node). */
import { leggiSiNo, norm } from './csv.ts';

export const ANCORAGGI = ['vrillee', 'coudee', 'anello'] as const;
export const FORME = ['asimmetrico (D)', 'falsamaglia', 'simmetrico (ovale)', 'HMS (Pera)'] as const;

/* corde, cordini e fettucce hanno la lunghezza */
export const haLunghezza = (prefisso: string) => prefisso === 'CRD' || prefisso === 'CDN' || prefisso === 'FTT';

export interface DatiCodice {
  codice_tipologia: string;
  anno_fabbricazione: string | number;
  lunghezza_corda: string | number | null;
  tipo_ancoraggio: string | null;
  forma_moschettone: string | null;
  sicura_moschettone: boolean | null;
}

export const computeAutoCode = (form: DatiCodice): string => {
  if (!form.codice_tipologia || !form.anno_fabbricazione) return '';
  const prefix = form.codice_tipologia.slice(0, 3).toUpperCase();
  let suffix = 'DPI';
  if (haLunghezza(prefix)) {
    const len = parseInt(String(form.lunghezza_corda || 0), 10);
    suffix = String(isNaN(len) ? 0 : Math.max(0, len)).padStart(3, '0');
  } else if (prefix === 'NCR') {
    if (form.tipo_ancoraggio === 'anello') suffix = 'NLL';
    else if (form.tipo_ancoraggio === 'coudee') suffix = 'CDE';
    else if (form.tipo_ancoraggio === 'vrillee') suffix = 'VRL';
    else suffix = '';
  } else if (prefix === 'MSC') {
    let letter = '';
    if (form.forma_moschettone === 'asimmetrico (D)') letter = 'D';
    else if (form.forma_moschettone === 'falsamaglia') letter = 'F';
    else if (form.forma_moschettone === 'HMS (Pera)') letter = 'P';
    else if (form.forma_moschettone === 'simmetrico (ovale)') letter = 'O';
    const safety = form.sicura_moschettone === true ? 'SG' : form.sicura_moschettone === false ? 'NG' : '';
    suffix = letter + safety;
  }
  return form.codice_tipologia + suffix + form.anno_fabbricazione;
};

export const CAMPI_MAGAZZINO = [
  { chiave: 'tipologia', etichetta: 'Tipologia', obbligatorio: true, alias: ['tipologia', 'tipo', 'articolo'] },
  { chiave: 'anno', etichetta: 'Anno di fabbricazione', obbligatorio: true, alias: ['anno di fabbricazione', 'anno fabbricazione', 'anno'] },
  { chiave: 'quantita', etichetta: 'Quantità', obbligatorio: false, alias: ['quantità', "quantita'", 'quantita', 'pezzi', 'numero', 'n. pezzi', 'giacenza'] },
  { chiave: 'marca', etichetta: 'Marca', obbligatorio: false, alias: ['marca'] },
  { chiave: 'modello', etichetta: 'Modello', obbligatorio: false, alias: ['modello'] },
  { chiave: 'lunghezza', etichetta: 'Lunghezza (corde, cordini, fettucce)', obbligatorio: false, alias: ['lunghezza', 'metri'] },
  { chiave: 'ancoraggio', etichetta: 'Tipo di ancoraggio', obbligatorio: false, alias: ['tipo di ancoraggio', 'ancoraggio'] },
  { chiave: 'forma', etichetta: 'Forma del moschettone', obbligatorio: false, alias: ['forma del moschettone', 'forma'] },
  { chiave: 'sicura', etichetta: 'Sicura (Sì/No)', obbligatorio: false, alias: ['sicura', 'con sicura', 'ghiera'] },
  { chiave: 'note', etichetta: 'Note', obbligatorio: false, alias: ['note', 'nota'] },
  { chiave: 'codice', etichetta: 'Codice (se vuoto lo crea il programma)', obbligatorio: false, alias: ['codice', 'codice articolo'] },
] as const;

export type CampoMagazzino = (typeof CAMPI_MAGAZZINO)[number]['chiave'];

export interface NuovoArticolo {
  codice_articolo: string;
  codice_tipologia: string;
  marca: string | null;
  modello: string | null;
  anno_fabbricazione: number;
  lunghezza_corda: number | null;
  tipo_ancoraggio: string | null;
  forma_moschettone: string | null;
  sicura_moschettone: boolean | null;
  note: string | null;
}

export interface RigaMagazzino {
  numero: number; // riga nel file (intestazione = 1)
  stato: 'nuovo' | 'presente' | 'unito' | 'errore';
  messaggio: string;
  descrizione: string;
  quantita: number;
  articolo: NuovoArticolo | null;
}

export interface ArticoloEsistente {
  codice_articolo: string;
  marca: string | null;
  modello: string | null;
}

const stesso = (a: ArticoloEsistente, b: ArticoloEsistente) => norm(a.marca) === norm(b.marca) && norm(a.modello) === norm(b.modello);

export function preparaMagazzino(
  dati: string[][],
  mappa: Record<CampoMagazzino, number>,
  tipologie: { codice_tipologia: string; tipologia: string }[],
  esistenti: ArticoloEsistente[],
): RigaMagazzino[] {
  const inArchivio = new Map(esistenti.map((a) => [norm(a.codice_articolo), a]));
  const inFile = new Map<string, RigaMagazzino>();

  return dati.map((r, idx): RigaMagazzino => {
    const cella = (c: CampoMagazzino) => (mappa[c] >= 0 ? (r[mappa[c]] ?? '').trim() : '');
    const numero = idx + 2;
    const descrizione = [cella('tipologia'), cella('marca'), cella('modello')].filter(Boolean).join(' ') || '—';
    const base = { numero, descrizione, quantita: 0, articolo: null };
    const errore = (messaggio: string): RigaMagazzino => ({ ...base, stato: 'errore', messaggio });

    const t = norm(cella('tipologia'));
    if (!t) return errore('Manca la tipologia.');
    const tipo = tipologie.find((x) => norm(x.tipologia) === t || norm(x.codice_tipologia) === t);
    if (!tipo) return errore(`Tipologia «${cella('tipologia')}» sconosciuta: scrivila come in Tipologie articoli.`);

    const anno = Number(cella('anno'));
    if (!Number.isInteger(anno) || anno < 1950) return errore("L'anno di fabbricazione è obbligatorio (intero ≥ 1950).");

    const q = cella('quantita');
    const quantita = q ? Number(q) : 0;
    if (!Number.isInteger(quantita) || quantita < 0) return errore('La quantità deve essere un numero intero, anche vuoto.');

    const prefix = tipo.codice_tipologia.slice(0, 3).toUpperCase();
    let lunghezza: number | null = null;
    let ancoraggio: string | null = null;
    let forma: string | null = null;
    let sicura: boolean | null = null;
    if (haLunghezza(prefix)) {
      const testo = cella('lunghezza').replace(/\s*(cm|m)$/i, '');
      lunghezza = Number(testo);
      if (!testo || !Number.isInteger(lunghezza) || lunghezza < 0) return errore('Manca la lunghezza (numero intero).');
    }
    if (prefix === 'NCR') {
      ancoraggio = ANCORAGGI.find((a) => a === norm(cella('ancoraggio'))) ?? null;
      if (!ancoraggio) return errore(`Tipo di ancoraggio: ${ANCORAGGI.join(', ')}.`);
    }
    if (prefix === 'MSC') {
      const f = norm(cella('forma'));
      forma = FORME.find((x) => norm(x) === f) ?? null;
      if (!forma) return errore(`Forma del moschettone: ${FORME.join(', ')}.`);
      sicura = leggiSiNo(cella('sicura')) ?? null;
      if (sicura === null) return errore('Per i moschettoni la colonna Sicura deve essere Sì o No.');
    }

    const articolo: NuovoArticolo = {
      codice_articolo: cella('codice'),
      codice_tipologia: tipo.codice_tipologia,
      marca: cella('marca') || null,
      modello: cella('modello') || null,
      anno_fabbricazione: anno,
      lunghezza_corda: lunghezza,
      tipo_ancoraggio: ancoraggio,
      forma_moschettone: forma,
      sicura_moschettone: sicura,
      note: cella('note') || null,
    };

    // il codice automatico non distingue marca e modello: se è già di un altro articolo si aggiunge -2, -3…
    const manuale = !!articolo.codice_articolo;
    const radice = articolo.codice_articolo || computeAutoCode(articolo);
    for (let n = 1; ; n++) {
      const codice = n === 1 ? radice : `${radice}-${n}`;
      articolo.codice_articolo = codice;
      const vecchio = inArchivio.get(norm(codice));
      const prima = inFile.get(norm(codice));
      if (vecchio && stesso(vecchio, articolo)) {
        return { ...base, stato: 'presente', messaggio: `${codice} è già in magazzino: saltato, quantità non toccata.` };
      }
      if (prima?.articolo && stesso(prima.articolo, articolo)) {
        prima.quantita += quantita;
        return { ...base, stato: 'unito', messaggio: `Stesso articolo della riga ${prima.numero}: quantità sommata.` };
      }
      if (!vecchio && !prima) break;
      if (manuale) return errore(`Il codice ${codice} è già usato da un altro articolo.`);
    }
    const riga: RigaMagazzino = { ...base, stato: 'nuovo', messaggio: '', quantita, articolo };
    inFile.set(norm(articolo.codice_articolo), riga);
    return riga;
  });
}
