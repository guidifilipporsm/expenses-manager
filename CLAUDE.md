# Expenses Manager — istruzioni per Claude

App per iPhone (PWA aggiunta alla Home da Safari) per segnare le spese di lavoro in giro per il mondo.
Regole di lavoro di Filippo: italiano sempre (anche nei commenti), spiegare scelte e alternative prima del codice,
confermare il disegno per modifiche grandi, errori sempre visibili, chiudere con "Cosa devi fare tu",
marcare le modifiche con `AGGIUNTA (gg/mm)` / `CORRETTO (gg/mm)`, aggiornare `docs/STATO.md` a fine lavoro.

## Decisioni prese
- **PWA statica** (HTML/CSS/JS senza librerie, senza build). Scartate: app nativa (Mac + 99 €/anno), Comandi Rapidi (niente grafica), Google Fogli (dati fuori dal telefono).
- **Dati solo sul telefono** in IndexedDB (`expenses-manager`: `spese`, `tassi`, `meta`). Mai dati veri nel repository.
- **Repository pubblico** con solo codice + **GitHub Pages** (28/11/2026). Pubblico = nessun minuto Actions consumato. L'indirizzo non va più cambiato: i dati sono legati all'indirizzo.
- **Niente GitHub Actions.** Pages si pubblica dal branch `main`, cartella radice.
- **Tassi di cambio**: prima BCE via Frankfurter (api.frankfurter.dev); per ARS, QAR, AED, SAR (o se la BCE non risponde) fawazahmed0/exchange-api. Tasso del giorno della spesa, salvato nella spesa. Si manda solo la data.
- **Google Maps**: link di ricerca `maps/search/?api=1&query=posto, città` (posto = luogo, altrimenti nome). Niente API a pagamento.
- **Backup**: un solo file `expenses-backup.json` (nome fisso, si sovrascrive), import JSON, avviso in app dopo 30 giorni. iOS non permette backup automatici né notifiche da una web app senza server.
- **Aggiornamenti**: il service worker usa "prima la rete", quindi le nuove versioni arrivano alla prima apertura con rete.
