# Personalizzazione GGFAQ

Questa copia del Gestionale Speleo è la versione degli autori (GitHub `poporni/GIC-gestionale-speleo`)
più poche modifiche del GGFAQ, tenute sul ramo git `ggfaq`:

| Cosa | Dove |
| --- | --- |
| Caratteri e colori GGFAQ | `src/ggfaq/ggfaq.css` + `src/ggfaq/fonts/` (riga di import in `src/main.tsx`) |
| Logo GGFAQ predefinito | `public/icona.png`, `public/logo.png`, `public/caricamento.png` |
| Pubblicazione su GitHub Pages + aggiornamento dagli autori | `.github/workflows/ggfaq-pubblica.yml` |
| Pubblicazione in `www.ggfaq.it/gestionale/` | `base` in `vite.config.ts`, `BASE_URL` in `src/App.tsx`, `src/components/PageLoader.tsx`, `src/lib/gruppo.ts` |

Valori da mettere nella pagina **Configurazione** del gestionale (salvati su Supabase, hanno la precedenza):
nome app «Gestionale GGFAQ», sottotitolo «Gruppo Grotte e Forre "F. De Marchi"»,
nome del gruppo «Club Alpino Italiano – Sezione dell'Aquila» (cosi' si vede che siamo CAI), colori
giallo logo `#F2C230`, giallo sfondo `#FBEFC4`, blu logo `#22302E`, blu sfondo `#E4E8E4`, logo = `public/icona.png` (rotondo, sfondo trasparente),
logo dei PDF = `public/logo.png` (scudo CAI + logo GGFAQ + scritta).

Per ricevere gli aggiornamenti degli autori: `..\aggiorna-gestionale.ps1` (vedi `..\LEGGIMI-AGGIORNAMENTI.txt`).
Licenza AGPL-3.0: questa versione modificata, pubblicata sul sito, deve avere il codice sorgente disponibile.
