/* Modalita' demo: si attiva solo sul sito di dimostrazione, con VITE_MODALITA_DEMO=1.
   Nella pagina di accesso compaiono gli utenti di prova (utente e magazziniere, mai l'admin).
   Le password si impostano con VITE_DEMO_PASSWORD_UTENTE e VITE_DEMO_PASSWORD_MAGAZZINIERE:
   sono pubbliche per definizione, quindi vanno usate solo per utenti inventati. */
const v = (nome: string): string => (((import.meta.env as Record<string, string | undefined>)[nome]) ?? '').trim();

export const MODALITA_DEMO: boolean = v('VITE_MODALITA_DEMO') === '1';

export interface AccountDemo {
  ruolo: string;
  email: string;
  password: string;
}

export const ACCOUNT_DEMO: AccountDemo[] = MODALITA_DEMO
  ? [
      { ruolo: 'Utente', email: 'demo-utente@example.org', password: v('VITE_DEMO_PASSWORD_UTENTE') },
      { ruolo: 'Magazziniere', email: 'demo-magazziniere@example.org', password: v('VITE_DEMO_PASSWORD_MAGAZZINIERE') },
    ]
  : [];
