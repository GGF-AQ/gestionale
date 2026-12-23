// Prova: node scripts/test-import-magazzino.ts
import assert from 'node:assert/strict';
import { CAMPI_MAGAZZINO, preparaMagazzino, type CampoMagazzino } from '../src/lib/articoli.ts';

const mappa = Object.fromEntries(CAMPI_MAGAZZINO.map((c, i) => [c.chiave, i])) as Record<CampoMagazzino, number>;
const tipi = [
  { codice_tipologia: 'DPICSC', tipologia: 'Casco' },
  { codice_tipologia: 'CRDSTT', tipologia: 'Corda statica' },
  { codice_tipologia: 'MSCALL', tipologia: 'Moschettone alluminio' },
];
const riga = (o: Partial<Record<CampoMagazzino, string>>) => CAMPI_MAGAZZINO.map((c) => o[c.chiave] ?? '');

const esito = preparaMagazzino([
  riga({ tipologia: 'casco', anno: '2020', marca: 'A', quantita: '2' }),
  riga({ tipologia: 'Casco', anno: '2020', marca: 'B' }),
  riga({ tipologia: 'DPICSC', anno: '2020', marca: 'a', quantita: '3' }),
  riga({ tipologia: 'Corda statica', anno: '2021', lunghezza: '50 m' }),
  riga({ tipologia: 'Corda statica', anno: '2021' }),
  riga({ tipologia: 'Moschettone alluminio', anno: '2022', forma: 'hms (pera)', sicura: 'sì' }),
  riga({ tipologia: 'Casco', anno: '2019', marca: 'Vecchio' }),
  riga({ tipologia: 'Trapano', anno: '2020' }),
  riga({ tipologia: 'Casco', anno: '2020', marca: 'C', codice: 'dpicscdpi2020' }),
], mappa, tipi, [{ codice_articolo: 'DPICSCDPI2019', marca: 'Vecchio', modello: null }]);

assert.deepEqual(esito.map((r) => r.stato), ['nuovo', 'nuovo', 'unito', 'nuovo', 'errore', 'nuovo', 'presente', 'errore', 'errore']);
assert.equal(esito[0].quantita, 5);
assert.equal(esito[1].articolo?.codice_articolo, 'DPICSCDPI2020-2');
assert.equal(esito[3].articolo?.codice_articolo, 'CRDSTT0502021');
assert.equal(esito[5].articolo?.codice_articolo, 'MSCALLPSG2022');
console.log('OK');
