# Stato del progetto

## Dove siamo (28/11/2026)
- Versione 1.0.0 pronta in locale (28/11 sera: cambi BCE + alternativa, un solo file di backup, Trasporti rivisti): aggiunta spesa con campi diversi per tipo, paese con bandiera, link Maps automatico,
  elenco con ricerca, dettaglio con modifica/elimina, riepilogo mese/anno con vista 🌍 (valute originali, 3 per riga) e € (convertito),
  backup JSON/CSV, funzionamento offline, icona per la Home.
- Provata in Chromium con schermo da iPhone 13 e tassi finti. **Non ancora provata su un iPhone vero.**
- Repository GitHub non ancora creato: si crea dopo il 2/12/2026 (account da tenere libero fino ad allora).

- 28/11 notte: app pubblicata su https://guidifilipporsm.github.io/expenses-manager/ e installata da Filippo sull'iPhone. Aggiunti: paese automatico dalla città (elenco in `citta.js` + città imparate dalle spese salvate), maiuscola automatica nei campi, separatore a barretta tra le valute, paesi SM/MC/HU/CA/MX.

## Prossimi passi
1. Aggiungere città/paesi quando servono (in `citta.js` e `PAESI` in `app.js`).
2. Idee per dopo: foto dello scontrino, raggruppare le spese per trasferta (es. "GP Silverstone"), widget, grafici per paese.
