import { supabase } from '@/lib/supabase';

const PAGINA = 1000;

/* Legge tutte le righe di una tabella o vista, a pagine da 1000 (il limite di Supabase per richiesta). */
export async function leggiTutte<T>(tabella: string, colonne: string): Promise<T[]> {
  const tutte: T[] = [];
  for (let from = 0; ; from += PAGINA) {
    const { data, error } = await supabase.from(tabella).select(colonne).range(from, from + PAGINA - 1);
    if (error) throw new Error(error.message);
    const pag = (data ?? []) as T[];
    tutte.push(...pag);
    if (pag.length < PAGINA) break;
  }
  return tutte;
}
