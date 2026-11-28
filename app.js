// Expenses Manager — logica dell'app
// Tutti i dati restano sul telefono (IndexedDB). L'unica richiesta esterna e' quella per i tassi di cambio:
// manda solo la data, mai importi, nomi o luoghi.
"use strict";

const VERSIONE = "1.0.0";

// ---------------------------------------------------------------------------
// Categorie e campi
// Ogni tipo dice quali campi mostrare:
//   desc  = descrizione (es. "Nome dell'evento", "Sport")
//   nome  = nome del locale / negozio
//   luogo = luogo (es. "Luogo dell'evento")
// Il link a Google Maps si crea da: luogo, altrimenti nome, + citta'. Se non c'e' nessuno dei due, niente link.
// ---------------------------------------------------------------------------
const LOCALE = { nome: "Nome del locale", phNome: "es. Dishoom" };
const NEGOZIO = { nome: "Nome del negozio", phNome: "es. Boots" };
const ACQUISTO = { desc: "Cosa hai comprato", phDesc: "es. maglia", nome: "Nome del negozio", phNome: "es. Uniqlo" };
const CAT = {
  cibo:   { n: "Cibo", c: "--c-cibo", sub: {
    "Ristorante": LOCALE, "Fast food": LOCALE, "Bar / caffè": LOCALE,
    "Supermercato": { nome: "Nome del supermercato", phNome: "es. Tesco Express" },
    "Delivery": { nome: "Nome del locale", phNome: "es. Nando's (via Deliveroo)" } } },
  svago:  { n: "Svago", c: "--c-svago", sub: {
    "Locale": LOCALE,
    "Evento": { desc: "Nome dell'evento", phDesc: "es. concerto Coldplay", luogo: "Luogo dell'evento", phLuogo: "es. Wembley Stadium" },
    "Sport": { desc: "Sport", phDesc: "es. tennis", luogo: "Dove", phLuogo: "es. centro tennis Hyde Park" },
    "Museo / cinema": LOCALE,
    "Altro svago": { desc: "Descrizione", phDesc: "es. karaoke", luogo: "Luogo (facoltativo)", phLuogo: "" } } },
  cura:   { n: "Cura personale", c: "--c-cura", sub: {
    "Igiene": NEGOZIO, "Farmacia": NEGOZIO,
    "Lavanderia": { nome: "Nome della lavanderia", phNome: "es. Laundrette Soho" },
    "Parrucchiere": { nome: "Nome del parrucchiere", phNome: "" } } },
  // CORRETTO (28/11): carburante e parcheggio in testa, parcheggio spostato qui da Svago, treno e bus separati
  trasp:  { n: "Trasporti", c: "--c-trasp", sub: {
    "Carburante": { nome: "Distributore", phNome: "es. Shell Brixton" },
    "Parcheggio": { desc: "Descrizione", phDesc: "es. 3 ore centro", luogo: "Luogo del parcheggio (facoltativo)", phLuogo: "es. Q-Park Soho" },
    "Taxi / Uber": { desc: "Tratta", phDesc: "es. hotel → circuito" },
    "Treno": { desc: "Tratta", phDesc: "es. Londra → Northampton" },
    "Bus": { desc: "Tratta", phDesc: "es. navetta per il circuito" },
    "Noleggio": { desc: "Descrizione", phDesc: "es. auto 3 giorni", nome: "Compagnia", phNome: "es. Hertz" },
    "Altro trasporto": { desc: "Descrizione", phDesc: "es. monopattino elettrico", luogo: "Luogo (facoltativo)", phLuogo: "" } } },
  regali: { n: "Regali", c: "--c-regali", sub: { "Per famiglia": ACQUISTO, "Per amici": ACQUISTO, "Souvenir": ACQUISTO } },
  shop:   { n: "Acquisti per me", c: "--c-shop", sub: { "Abbigliamento": ACQUISTO, "Elettronica": ACQUISTO, "Altro acquisto": ACQUISTO } },
  altro:  { n: "Altro", c: "--c-altro", sub: { "": { desc: "Descrizione", phDesc: "scrivi tu che spesa è", luogo: "Luogo (facoltativo)", phLuogo: "" } } }
};

// Paesi dei viaggi + scali piu' comuni. La valuta proposta cambia col paese, ma si puo' cambiare a mano.
const PAESI = [
  ["IT","Italia","EUR"],["ES","Spagna","EUR"],["FR","Francia","EUR"],["NL","Olanda","EUR"],["DE","Germania","EUR"],
  ["AT","Austria","EUR"],["PT","Portogallo","EUR"],["CZ","Rep. Ceca","CZK"],["GB","Regno Unito","GBP"],
  ["US","Stati Uniti","USD"],["BR","Brasile","BRL"],["AR","Argentina","ARS"],["MY","Malesia","MYR"],
  ["TH","Thailandia","THB"],["ID","Indonesia","IDR"],["JP","Giappone","JPY"],["AU","Australia","AUD"],
  ["QA","Qatar","QAR"],["AE","Emirati Arabi","AED"],["SA","Arabia Saudita","SAR"],["TR","Turchia","TRY"],
  ["CH","Svizzera","CHF"],["SG","Singapore","SGD"],["HK","Hong Kong","HKD"],
  // AGGIUNTA (28/11)
  ["SM","San Marino","EUR"],["MC","Monaco (Principato)","EUR"],["HU","Ungheria","HUF"],["CA","Canada","CAD"],["MX","Messico","MXN"]
];
const VALUTE = [...new Set(PAESI.map(p => p[2]))];
const paese = cod => PAESI.find(p => p[0] === cod);
const bandiera = cod => cod ? String.fromCodePoint(...[...cod.toUpperCase()].map(ch => 127397 + ch.charCodeAt(0))) : "";

// ---------------------------------------------------------------------------
// Utilita'
// ---------------------------------------------------------------------------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
const fmt = (v, cur) => { try { return new Intl.NumberFormat("it-IT", { style: "currency", currency: cur }).format(v); } catch (e) { return v.toFixed(2) + " " + cur; } };
const oggiISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const numero = s => { const t = String(s ?? "").trim().replace(/\s/g, ""); if (!t) return NaN;
  // accetta "12,50", "12.50", "1.234,50"
  const n = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t; return Number(n); };
const mapsUrl = (posto, citta) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([posto, citta].filter(Boolean).join(", "));
const campi = e => (CAT[e.cat]?.sub?.[e.sub]) || {};
const postoMaps = e => (e.luogo || "").trim() || (e.nome || "").trim();
function linkMaps(e) {
  if (e.link) return e.link;
  const p = postoMaps(e);
  return p ? mapsUrl(p, e.citta) : null; // senza luogo o nome non creo il link
}
const titolo = e => e.desc || e.nome || e.sub || CAT[e.cat]?.n || "Spesa";

function toast(testo, errore = false) {
  const t = document.createElement("div"); t.className = "toast" + (errore ? " err" : ""); t.textContent = testo;
  t.setAttribute("role", errore ? "alert" : "status"); document.body.append(t);
  setTimeout(() => t.remove(), errore ? 6000 : 2500);
}
// Nessun errore silenzioso: tutto cio' che va storto finisce a schermo e in console
window.addEventListener("error", ev => toast("Errore: " + ev.message, true));
window.addEventListener("unhandledrejection", ev => { console.error(ev.reason); toast("Errore: " + (ev.reason?.message || ev.reason), true); });

// ---------------------------------------------------------------------------
// Archivio sul telefono (IndexedDB)
//   spese: una riga per spesa
//   tassi: tabella dei cambi per data (cache, cosi' offline si riusa)
//   meta : impostazioni (ultimo paese, ultimo backup)
// ---------------------------------------------------------------------------
const DB = { db: null };
function apriDB() {
  return new Promise((ok, ko) => {
    let r;
    try { r = indexedDB.open("expenses-manager", 1); } catch (e) { ko(e); return; }
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("spese")) db.createObjectStore("spese", { keyPath: "id" });
      if (!db.objectStoreNames.contains("tassi")) db.createObjectStore("tassi", { keyPath: "data" });
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "k" });
    };
    r.onsuccess = () => { DB.db = r.result; ok(); };
    r.onerror = () => ko(r.error || new Error("impossibile aprire l'archivio"));
    r.onblocked = () => ko(new Error("archivio bloccato da un'altra finestra dell'app: chiudila e riapri"));
  });
}
function tx(store, mode, fn) {
  return new Promise((ok, ko) => {
    const t = DB.db.transaction(store, mode); const s = t.objectStore(store); let res;
    const r = fn(s); if (r) r.onsuccess = () => { res = r.result; };
    t.oncomplete = () => ok(res); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error || new Error("operazione annullata"));
  });
}
const tutte = store => tx(store, "readonly", s => s.getAll());
const metti = (store, v) => tx(store, "readwrite", s => s.put(v));
const togli = (store, k) => tx(store, "readwrite", s => s.delete(k));
const leggi = (store, k) => tx(store, "readonly", s => s.get(k));
async function getMeta(k, def) { const r = await leggi("meta", k); return r ? r.v : def; }
const setMeta = (k, v) => metti("meta", { k, v });

// ---------------------------------------------------------------------------
// Tassi di cambio — CORRETTO (28/11): prima la BCE, poi l'alternativa
// 1) BCE tramite Frankfurter (api.frankfurter.dev): tassi ufficiali di riferimento, gratis, senza chiave.
//    Copre ~30 valute (GBP, USD, BRL, CZK, JPY, AUD, MYR, THB, IDR, TRY, CHF, SGD, HKD...).
//    Nei fine settimana e festivi la BCE non pubblica: Frankfurter restituisce l'ultimo giorno lavorativo.
// 2) fawazahmed0/exchange-api (dati CC0, 200+ valute) per quelle che la BCE non ha: ARS, QAR, AED, SAR.
//    Si usa anche se la BCE non risponde.
// Tasso = unita' di valuta per 1 euro, del giorno della spesa, salvato nella spesa (non cambia piu').
// ---------------------------------------------------------------------------
const VALUTE_BCE = ["AUD","BRL","CAD","CHF","CNY","CZK","DKK","GBP","HKD","HUF","IDR","ILS","INR","ISK","JPY","KRW","MXN","MYR","NOK","NZD","PHP","PLN","RON","SEK","SGD","THB","TRY","USD","ZAR"];
const FONTI = {
  bce: { nome: "BCE (Frankfurter)", url: data => [data >= oggiISO() ? "https://api.frankfurter.dev/v1/latest?base=EUR" : `https://api.frankfurter.dev/v1/${data}?base=EUR`],
         leggi: j => { if (!j.rates) throw new Error("formato inatteso"); const t = {}; for (const [k, v] of Object.entries(j.rates)) t[k.toLowerCase()] = v; return t; } },
  alt: { nome: "exchange-api", url: data => data >= oggiISO()
           ? ["https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.min.json", "https://latest.currency-api.pages.dev/v1/currencies/eur.min.json"]
           : [`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${data.replace(/-/g, ".")}/v1/currencies/eur.min.json`, `https://${data}.currency-api.pages.dev/v1/currencies/eur.min.json`],
         leggi: j => { if (!j.eur || typeof j.eur !== "object") throw new Error("formato inatteso"); return j.eur; } }
};
async function tabellaTassi(fonte, data) {
  const chiave = fonte + "|" + data;
  const salvata = await leggi("tassi", chiave);
  if (salvata) return salvata;
  let ultimoErrore;
  for (const u of FONTI[fonte].url(data)) {
    try {
      const r = await fetch(u, { cache: "no-store" });
      if (!r.ok) throw new Error("risposta " + r.status);
      const j = await r.json();
      const tab = { data: chiave, dataFonte: j.date, eur: FONTI[fonte].leggi(j), fonte: FONTI[fonte].nome };
      await metti("tassi", tab);
      return tab;
    } catch (e) { ultimoErrore = e; console.warn("Tassi non scaricati da", u, e); }
  }
  throw new Error("tassi di cambio non disponibili (" + (ultimoErrore?.message || "rete assente") + ")");
}
// Cerca il tasso: BCE se la valuta c'e', altrimenti (o se la BCE non risponde) l'alternativa
async function trovaTasso(val, data) {
  const v = val.toLowerCase(); let errore;
  for (const fonte of VALUTE_BCE.includes(val) ? ["bce", "alt"] : ["alt"]) {
    try { const tab = await tabellaTassi(fonte, data); const t = tab.eur[v]; if (t > 0) return { t, tab }; errore = new Error("tasso per " + val + " non trovato"); }
    catch (e) { errore = e; }
  }
  throw errore;
}
// Riempie eur/tasso di una spesa. Restituisce true se ci e' riuscito.
async function calcolaEuro(e) {
  if (e.eurManuale) return true;
  if (e.val === "EUR") { e.eur = e.imp; e.tasso = 1; e.fonteTasso = "-"; return true; }
  const { t, tab } = await trovaTasso(e.val, e.data);
  e.tasso = t; e.eur = Math.round(e.imp / t * 100) / 100; e.dataTasso = tab.dataFonte; e.fonteTasso = tab.fonte;
  return true;
}
// Riprova le spese rimaste senza euro (es. salvate offline in aereo)
let riprovando = false;
async function riprovaInAttesa() {
  if (riprovando) return; riprovando = true;
  try {
    const attesa = SPESE.filter(e => e.eur == null);
    let fatte = 0, errore = null;
    for (const e of attesa) {
      try { await calcolaEuro(e); await metti("spese", e); fatte++; } catch (err) { errore = err; break; }
    }
    if (fatte) { toast(`Cambio in euro calcolato per ${fatte} spes${fatte === 1 ? "a" : "e"}`); ridisegna(); }
    STATO.erroreTassi = errore ? errore.message : null;
    disegnaAvvisi();
  } finally { riprovando = false; }
}

// ---------------------------------------------------------------------------
// Stato dell'app
// ---------------------------------------------------------------------------
let SPESE = [];
// AGGIUNTA (28/11): citta' -> paese imparate dalle spese salvate (hanno la precedenza sull'elenco fisso)
let CITTA_IMPARATE = {};
function paeseDaCitta(citta) { const k = normCitta(citta); return k ? (CITTA_IMPARATE[k] || INDICE_CITTA[k] || null) : null; }
let timerCitta = null;
function cittaCambiata() {
  clearTimeout(timerCitta);
  timerCitta = setTimeout(() => {
    const p = paeseDaCitta($("f-citta").value), h = $("f-paesehint");
    if (!p || !paese(p)) { h.textContent = ""; return; }
    if ($("f-paese").value !== p) { $("f-paese").value = p; $("f-val").value = paese(p)[2]; aggiornaHintEuro(); }
    h.textContent = `${bandiera(p)} Paese preso dalla città: se è sbagliato cambialo, me lo ricorderò.`;
  }, 350);
}
const STATO = { cat: "cibo", sub: "Ristorante", modifica: null, periodo: "mese", vista: "tutte", ref: oggiISO().slice(0, 7), erroreTassi: null, persistente: null, ultimoBackup: null };

// ---------------------------------------------------------------------------
// Modulo "Aggiungi spesa"
// ---------------------------------------------------------------------------
function disegnaChips() {
  const fc = $("f-cat"), fs = $("f-sub"); fc.innerHTML = ""; fs.innerHTML = "";
  for (const [k, c] of Object.entries(CAT)) {
    const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = c.n;
    b.style.setProperty("--cc", `var(${c.c})`); b.setAttribute("aria-pressed", k === STATO.cat);
    b.onclick = () => { STATO.cat = k; STATO.sub = Object.keys(CAT[k].sub)[0]; disegnaChips(); };
    fc.append(b);
  }
  const subs = Object.keys(CAT[STATO.cat].sub);
  $("w-sub").hidden = subs.length === 1 && subs[0] === "";
  subs.forEach(s => {
    if (!s) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = s;
    b.style.setProperty("--cc", `var(${CAT[STATO.cat].c})`); b.setAttribute("aria-pressed", s === STATO.sub);
    b.onclick = () => { STATO.sub = s; disegnaChips(); };
    fs.append(b);
  });
  const f = CAT[STATO.cat].sub[STATO.sub] || {};
  for (const k of ["desc", "nome", "luogo"]) {
    $("w-" + k).hidden = !f[k];
    if (f[k]) { $("l-" + k).textContent = f[k]; $("f-" + k).placeholder = f["ph" + k[0].toUpperCase() + k.slice(1)] || ""; }
  }
  aggiornaMaps();
}
function letturaModulo() {
  const f = CAT[STATO.cat].sub[STATO.sub] || {};
  return {
    desc: f.desc ? $("f-desc").value.trim() : "", nome: f.nome ? $("f-nome").value.trim() : "",
    luogo: f.luogo ? $("f-luogo").value.trim() : "", citta: $("f-citta").value.trim(), link: $("f-link").value.trim()
  };
}
function aggiornaMaps() {
  const m = letturaModulo(), el = $("f-maps"), posto = m.luogo || m.nome;
  if (m.link) { el.innerHTML = `<span>📍 Link esatto inserito</span><a href="${esc(m.link)}" target="_blank" rel="noopener">Apri in Maps ↗</a>`; return; }
  if (!posto) { el.innerHTML = `<span>${CAT[STATO.cat].sub[STATO.sub]?.nome || CAT[STATO.cat].sub[STATO.sub]?.luogo ? "Scrivi il posto e la città: il link a Google Maps si crea da solo." : "Per questo tipo il link a Google Maps non serve."}</span>`; return; }
  el.innerHTML = `<span>📍 ${esc([posto, m.citta].filter(Boolean).join(", "))}</span><a href="${esc(mapsUrl(posto, m.citta))}" target="_blank" rel="noopener">Controlla in Maps ↗</a>`;
}
function aggiornaHintEuro() {
  const v = $("f-val").value, n = numero($("f-imp").value), h = $("f-eurhint");
  if (v === "EUR" || !(n > 0)) { h.textContent = ""; return; }
  const d = $("f-data").value || oggiISO();
  Promise.all([leggi("tassi", "bce|" + d), leggi("tassi", "alt|" + d)]).then(([b, a]) => {
    const tab = [b, a].find(x => x?.eur?.[v.toLowerCase()] > 0), t = tab?.eur?.[v.toLowerCase()];
    h.textContent = t ? `≈ ${fmt(n / t, "EUR")} (cambio ${tab.fonte} del ${tab.dataFonte})` : "Il valore in euro si calcola al salvataggio.";
  }).catch(() => { h.textContent = ""; });
}
function svuotaModulo() {
  ["f-imp", "f-desc", "f-nome", "f-luogo", "f-note", "f-link", "f-eur"].forEach(i => $(i).value = "");
  $("f-data").value = oggiISO(); $("f-altro").open = false;
  STATO.modifica = null; $("f-titolo").textContent = "Aggiungi spesa"; $("f-salva").textContent = "Salva spesa"; $("f-annulla").hidden = true;
  aggiornaMaps(); aggiornaHintEuro();
}
async function salva() {
  const msg = $("f-msg"); msg.className = "msg"; msg.textContent = "";
  const imp = numero($("f-imp").value);
  if (!(imp > 0)) { msg.className = "msg err"; msg.textContent = "Scrivi un importo maggiore di zero, es. 12,50."; $("f-imp").focus(); return; }
  const eurTxt = $("f-eur").value.trim(), eurMan = eurTxt ? numero(eurTxt) : null;
  if (eurTxt && !(eurMan > 0)) { msg.className = "msg err"; msg.textContent = "L'importo in euro non è un numero valido: correggilo o lascialo vuoto."; $("f-altro").open = true; $("f-eur").focus(); return; }
  const link = $("f-link").value.trim();
  if (link && !/^https:\/\//i.test(link)) { msg.className = "msg err"; msg.textContent = "Il link deve iniziare con https://"; $("f-altro").open = true; $("f-link").focus(); return; }
  const m = letturaModulo(), vecchia = STATO.modifica ? SPESE.find(x => x.id === STATO.modifica) : null;
  const e = {
    id: vecchia?.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
    creata: vecchia?.creata || new Date().toISOString(), modificata: vecchia ? new Date().toISOString() : undefined,
    data: $("f-data").value || oggiISO(), imp, val: $("f-val").value, paese: $("f-paese").value,
    cat: STATO.cat, sub: STATO.sub, ...m, note: $("f-note").value.trim(),
    eur: null, tasso: null, eurManuale: eurMan != null
  };
  if (eurMan != null) { e.eur = Math.round(eurMan * 100) / 100; e.tasso = imp / eurMan; e.fonteTasso = "inserito a mano"; }
  else if (vecchia && vecchia.val === e.val && vecchia.data === e.data && vecchia.imp === e.imp && vecchia.eur != null && !vecchia.eurManuale) {
    // stessa valuta, data e importo: tengo il cambio gia' salvato
    Object.assign(e, { eur: vecchia.eur, tasso: vecchia.tasso, dataTasso: vecchia.dataTasso, fonteTasso: vecchia.fonteTasso });
  }
  // 1) salvo subito la spesa, cosi' non si perde anche se la rete non c'e'
  try { await metti("spese", e); }
  catch (err) { msg.className = "msg err"; msg.textContent = "Spesa NON salvata: " + err.message; return; }
  const i = SPESE.findIndex(x => x.id === e.id); if (i >= 0) SPESE[i] = e; else SPESE.push(e);
  await setMeta("ultimoPaese", e.paese).catch(console.error);
  if (e.citta && e.paese) { CITTA_IMPARATE[normCitta(e.citta)] = e.paese; await setMeta("cittaImparate", CITTA_IMPARATE).catch(console.error); }
  // 2) poi provo a calcolare gli euro
  let nota = "";
  if (e.eur == null) {
    try { await calcolaEuro(e); await metti("spese", e); STATO.erroreTassi = null; }
    catch (err) { STATO.erroreTassi = err.message; nota = " · euro da calcolare quando torna la rete"; }
  }
  msg.className = "msg ok";
  msg.textContent = `${vecchia ? "Modificata" : "Salvata"}: ${fmt(imp, e.val)}${e.eur != null && e.val !== "EUR" ? " (" + fmt(e.eur, "EUR") + ")" : ""} · ${CAT[e.cat].n}${nota}`;
  svuotaModulo(); ridisegna();
  if (vecchia) vai("v-list");
}
function caricaInModulo(e) {
  STATO.cat = e.cat; STATO.sub = e.sub; STATO.modifica = e.id;
  $("f-imp").value = String(e.imp).replace(".", ","); $("f-val").value = e.val; $("f-paese").value = e.paese || "";
  for (const k of ["desc", "nome", "luogo", "citta", "note", "link"]) $("f-" + k).value = e[k] || "";
  $("f-data").value = e.data; $("f-eur").value = e.eurManuale ? String(e.eur).replace(".", ",") : "";
  $("f-altro").open = !!(e.link || e.eurManuale || e.data !== oggiISO());
  $("f-titolo").textContent = "Modifica spesa"; $("f-salva").textContent = "Salva modifiche"; $("f-annulla").hidden = false;
  disegnaChips(); aggiornaHintEuro(); vai("v-add"); window.scrollTo(0, 0);
}

// ---------------------------------------------------------------------------
// Elenco spese
// ---------------------------------------------------------------------------
function disegnaLista() {
  const l = $("lista"), q = $("l-cerca").value.trim().toLowerCase();
  const el = [...SPESE].sort((a, b) => (b.data + b.creata).localeCompare(a.data + a.creata))
    .filter(e => !q || [e.desc, e.nome, e.luogo, e.citta, e.note, e.sub, CAT[e.cat]?.n, paese(e.paese)?.[1]].join(" ").toLowerCase().includes(q));
  if (!el.length) { l.innerHTML = `<div class="empty">${SPESE.length ? "Nessuna spesa trovata." : "Ancora nessuna spesa. Aggiungi la prima dalla scheda ＋ Aggiungi."}</div>`; return; }
  l.innerHTML = el.slice(0, 300).map(e => `
    <button class="item" data-id="${esc(e.id)}" style="--cc:var(${CAT[e.cat]?.c || "--c-altro"})">
      <span class="dot"></span>
      <div style="min-width:0"><div class="t">${esc(titolo(e))}</div>
        <div class="s">${new Date(e.data + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" })} · ${esc(e.sub || CAT[e.cat]?.n)}${e.citta ? " · " + esc(e.citta) : ""} ${bandiera(e.paese)}</div></div>
      <div class="v">${fmt(e.imp, e.val)}${e.val !== "EUR" ? `<small>${e.eur != null ? fmt(e.eur, "EUR") : "€ in attesa"}</small>` : ""}</div>
    </button>`).join("") + (el.length > 300 ? `<div class="empty">Mostro le ultime 300: usa la ricerca per le altre.</div>` : "");
  l.querySelectorAll(".item").forEach(b => b.onclick = () => apriDettaglio(b.dataset.id));
}
function apriDettaglio(id) {
  const e = SPESE.find(x => x.id === id); if (!e) return;
  const f = campi(e), lm = linkMaps(e), p = paese(e.paese);
  const righe = [
    ["Data", new Date(e.data + "T12:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" })],
    ["Categoria", esc(CAT[e.cat]?.n + (e.sub ? " · " + e.sub : ""))],
    f.desc && e.desc ? [f.desc, esc(e.desc)] : null,
    f.nome && e.nome ? [f.nome, esc(e.nome)] : null,
    f.luogo && e.luogo ? [f.luogo.replace(" (facoltativo)", ""), esc(e.luogo)] : null,
    e.citta || p ? ["Dove", esc([e.citta, p ? bandiera(p[0]) + " " + p[1] : ""].filter(Boolean).join(", "))] : null,
    lm ? ["Google Maps", `<a href="${esc(lm)}" target="_blank" rel="noopener">Apri ↗</a>`] : null,
    e.val !== "EUR" ? ["In euro", e.eur != null ? `${fmt(e.eur, "EUR")} <span class="tag">${e.eurManuale ? "inserito a mano" : "1 € = " + (+e.tasso).toLocaleString("it-IT", { maximumFractionDigits: 4 }) + " " + e.val + " · " + (e.fonteTasso || "") + " " + (e.dataTasso || "")}</span>` : "in attesa di rete"] : null,
    e.note ? ["Note", esc(e.note).replace(/\n/g, "<br>")] : null
  ].filter(Boolean);
  $("sheet-body").innerHTML = `
    <div class="period"><span class="tag" style="color:var(${CAT[e.cat]?.c})">● ${esc(CAT[e.cat]?.n)}</span><button class="iconbtn" id="d-chiudi" aria-label="Chiudi">✕</button></div>
    <div><div class="big">${fmt(e.imp, e.val)}</div><h2 style="margin-top:4px">${esc(titolo(e))}</h2></div>
    <dl class="kv">${righe.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>
    <div class="btns"><button class="btn ghost" id="d-mod">Modifica</button><button class="btn danger" id="d-del">Elimina</button></div>`;
  $("sheet").hidden = false;
  $("d-chiudi").onclick = chiudiDettaglio;
  $("d-mod").onclick = () => { chiudiDettaglio(); caricaInModulo(e); };
  const del = $("d-del");
  del.onclick = async () => {
    if (!del.classList.contains("sure")) { del.classList.add("sure"); del.textContent = "Tocca ancora per eliminare"; return; }
    try { await togli("spese", e.id); SPESE = SPESE.filter(x => x.id !== e.id); chiudiDettaglio(); ridisegna(); toast("Spesa eliminata"); }
    catch (err) { toast("Spesa NON eliminata: " + err.message, true); }
  };
}
function chiudiDettaglio() { $("sheet").hidden = true; $("sheet-body").innerHTML = ""; }
$("sheet").addEventListener("click", ev => { if (ev.target === $("sheet")) chiudiDettaglio(); });

// ---------------------------------------------------------------------------
// Riepilogo mese / anno
// Vista 🌍: totali nella valuta originale, 3 valute per riga separate da una barretta.
// Vista €: tutto convertito in euro col cambio salvato in ogni spesa.
// ---------------------------------------------------------------------------
const MESI = ["G","F","M","A","M","G","L","A","S","O","N","D"];
// CORRETTO (28/11): ordino le valute per peso in euro, non per cifra (12.000 ARS non e' "piu'" di 40 £)
function righeValute(mappa, pesoEur) {
  const voci = Object.entries(mappa).sort((a, b) => (pesoEur[b[0]] || 0) - (pesoEur[a[0]] || 0)).map(([v, t]) => fmt(t, v));
  const righe = []; for (let i = 0; i < voci.length; i += 3) righe.push(voci.slice(i, i + 3));
  return righe.map(r => `<div class="totrow">${r.map(x => `<span class="cv">${esc(x)}</span>`).join('<span class="sep" aria-hidden="true"></span>')}</div>`).join("");
}
function disegnaRiepilogo() {
  const { periodo, vista } = STATO; let ref = STATO.ref;
  if (periodo === "anno") ref = ref.slice(0, 4);
  const [y, m] = STATO.ref.split("-").map(Number);
  $("r-nome").textContent = periodo === "mese" ? new Date(y, m - 1, 1).toLocaleDateString("it-IT", { month: "long", year: "numeric" }) : String(y);
  const sel = SPESE.filter(e => e.data.startsWith(ref));
  const inEuro = vista === "eur", senza = inEuro ? sel.filter(e => e.eur == null) : [];
  const valore = e => inEuro ? (e.eur ?? 0) : e.imp;
  // totali
  let tot = "";
  if (!sel.length) tot = `<div class="tag">Nessuna spesa in questo ${periodo}</div>`;
  else if (inEuro) tot = `<div class="big">${fmt(sel.reduce((s, e) => s + (e.eur ?? 0), 0), "EUR")}</div>`;
  else { const pv = {}, pe = {}; sel.forEach(e => { pv[e.val] = (pv[e.val] || 0) + e.imp; pe[e.val] = (pe[e.val] || 0) + (e.eur ?? 0); }); tot = Object.keys(pv).length === 1 ? `<div class="big">${fmt(Object.values(pv)[0], Object.keys(pv)[0])}</div>` : righeValute(pv, pe); }
  if (sel.length) tot += `<div class="tag" style="margin-top:4px">${sel.length} spes${sel.length === 1 ? "a" : "e"}${senza.length ? ` · ${senza.length} senza cambio, escluse dal totale` : ""}</div>`;
  $("r-tot").innerHTML = tot;
  // grafico dei 12 mesi (solo vista anno, in euro: e' l'unico modo di confrontare mesi con valute diverse)
  if (periodo === "anno") {
    const pm = Array(12).fill(0); sel.forEach(e => pm[+e.data.slice(5, 7) - 1] += e.eur ?? 0);
    const max = Math.max(...pm, 1);
    $("r-anno").innerHTML = `<div class="lbl">Andamento mensile in euro</div><div class="months">${pm.map((v, i) => `<div class="${v ? "" : "zero"}" style="height:${(v / max * 100).toFixed(1)}%" title="${esc(MESI[i] + ": " + fmt(v, "EUR"))}"></div>`).join("")}</div><div class="mlabels">${MESI.map(x => `<span>${x}</span>`).join("")}</div>`;
  } else $("r-anno").innerHTML = "";
  // barre per categoria
  const pc = {};
  sel.forEach(e => { const c = pc[e.cat] ||= { eur: 0, val: {} }; c.eur += e.eur ?? 0; c.val[e.val] = (c.val[e.val] || 0) + valore(e); });
  const ord = Object.entries(pc).sort((a, b) => b[1].eur - a[1].eur);
  const max = Math.max(...ord.map(([, c]) => c.eur), 0.01);
  $("r-bars").innerHTML = ord.length ? `<div class="lbl">Per categoria</div>` + ord.map(([k, c]) => {
    const testo = inEuro ? fmt(c.eur, "EUR") : Object.entries(c.val).map(([v, t]) => fmt(t, v)).join("<br>");
    return `<div class="bar" style="--cc:var(${CAT[k]?.c})"><span>${esc(CAT[k]?.n)}</span><div class="track"><div class="fill" style="width:${(c.eur / max * 100).toFixed(1)}%"></div></div><span class="n">${testo}</span></div>`;
  }).join("") : "";
}
function sposta(d) {
  const [y, m] = STATO.ref.split("-").map(Number);
  const n = STATO.periodo === "mese" ? new Date(y, m - 1 + d, 1) : new Date(y + d, m - 1, 1);
  STATO.ref = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`; disegnaRiepilogo();
}

// ---------------------------------------------------------------------------
// Avvisi in alto (cambio non disponibile, backup da fare, dati non protetti)
// ---------------------------------------------------------------------------
function disegnaAvvisi() {
  const a = [];
  const attesa = SPESE.filter(e => e.eur == null).length;
  if (attesa) a.push(`<div class="banner warn"><span>${attesa} spes${attesa === 1 ? "a" : "e"} senza valore in euro${STATO.erroreTassi ? ": " + esc(STATO.erroreTassi) : ""}.</span><button id="a-riprova">Riprova</button></div>`);
  const giorni = STATO.ultimoBackup ? (Date.now() - new Date(STATO.ultimoBackup)) / 864e5 : Infinity;
  if (SPESE.length >= 5 && giorni > 30) a.push(`<div class="banner"><span>${STATO.ultimoBackup ? "Ultimo backup più di 30 giorni fa." : "Non hai ancora fatto un backup."}</span><button id="a-backup">Fai backup</button></div>`);
  $("avvisi").innerHTML = a.join("");
  $("a-riprova") && ($("a-riprova").onclick = riprovaInAttesa);
  $("a-backup") && ($("a-backup").onclick = esportaBackup);
}

// ---------------------------------------------------------------------------
// Backup: file JSON da salvare in File / iCloud Drive, e CSV per Excel/MATLAB/Python
// ---------------------------------------------------------------------------
async function condividiFile(nome, tipo, testo) {
  const file = new File([testo], nome, { type: tipo });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nome }); return true; }
    catch (e) { if (e.name === "AbortError") return false; console.warn("share fallito, provo download", e); }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = nome; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  return true;
}
async function esportaBackup() {
  const dati = { app: "expenses-manager", versione: VERSIONE, esportato: new Date().toISOString(), spese: SPESE };
  // CORRETTO (28/11): nome sempre uguale, cosi' in File si sovrascrive il backup precedente
  const ok = await condividiFile("expenses-backup.json", "application/json", JSON.stringify(dati, null, 1));
  if (ok) { STATO.ultimoBackup = new Date().toISOString(); await setMeta("ultimoBackup", STATO.ultimoBackup); disegnaAvvisi(); toast("Backup creato: salvalo in File o iCloud Drive"); }
}
async function importaBackup(file) {
  let dati;
  try { dati = JSON.parse(await file.text()); } catch (e) { toast("File non valido: non è un backup di Expenses Manager", true); return; }
  if (dati?.app !== "expenses-manager" || !Array.isArray(dati.spese)) { toast("File non valido: non è un backup di Expenses Manager", true); return; }
  const valide = dati.spese.filter(e => e && e.id && e.data && e.imp > 0 && e.val && CAT[e.cat]);
  const scartate = dati.spese.length - valide.length;
  const nuove = valide.filter(e => !SPESE.some(x => x.id === e.id)).length;
  try {
    await new Promise((ok, ko) => { const t = DB.db.transaction("spese", "readwrite"); valide.forEach(e => t.objectStore("spese").put(e)); t.oncomplete = ok; t.onerror = () => ko(t.error); });
  } catch (e) { toast("Importazione NON riuscita: " + e.message, true); return; }
  SPESE = await tutte("spese"); ridisegna(); chiudiDettaglio();
  toast(`Importate ${valide.length} spese (${nuove} nuove, ${valide.length - nuove} aggiornate)${scartate ? `, ${scartate} scartate perché incomplete` : ""}`, scartate > 0);
}
function apriImpostazioni() {
  const tot = SPESE.length;
  $("sheet-body").innerHTML = `
    <div class="period"><h2>Backup e impostazioni</h2><button class="iconbtn" id="i-chiudi" aria-label="Chiudi">✕</button></div>
    <dl class="kv">
      <dt>Spese salvate</dt><dd>${tot}</dd>
      <dt>Ultimo backup</dt><dd>${STATO.ultimoBackup ? new Date(STATO.ultimoBackup).toLocaleString("it-IT") : "mai"}</dd>
      <dt>Protezione dati</dt><dd>${STATO.persistente === true ? "attiva: iOS non cancella i dati per liberare spazio" : STATO.persistente === false ? "non concessa da iOS: fai backup regolari" : "non verificabile su questo browser"}</dd>
      <dt>Versione</dt><dd>${VERSIONE}</dd>
    </dl>
    <button class="btn" id="i-backup">Esporta backup (.json)</button>
    <button class="btn ghost" id="i-import">Importa un backup</button>
    <div class="hint">I dati stanno solo su questo iPhone. Il backup è un solo file, expenses-backup.json: salvalo in File o iCloud Drive sopra quello vecchio. L'app ti avvisa quando è passato più di un mese. Se cancelli i dati dei siti di Safari, le spese si perdono e servirà il backup.</div>`;
  $("sheet").hidden = false;
  $("i-chiudi").onclick = chiudiDettaglio;
  $("i-backup").onclick = esportaBackup; $("i-import").onclick = () => $("imp-file").click();
}
$("imp-file").onchange = ev => { const f = ev.target.files[0]; ev.target.value = ""; if (f) importaBackup(f); };

// ---------------------------------------------------------------------------
// Navigazione e avvio
// ---------------------------------------------------------------------------
function vai(v) {
  document.querySelectorAll("nav button").forEach(x => x.dataset.v === v ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"));
  ["v-add", "v-list", "v-riep"].forEach(id => $(id).hidden = id !== v);
}
function ridisegna() { disegnaLista(); disegnaRiepilogo(); disegnaAvvisi(); }

async function avvio() {
  PAESI.forEach(p => $("f-paese").add(new Option(`${bandiera(p[0])} ${p[1]}`, p[0])));
  VALUTE.forEach(v => $("f-val").add(new Option(v, v)));
  $("f-data").value = oggiISO();
  document.querySelectorAll("nav button").forEach(b => b.onclick = () => vai(b.dataset.v));
  $("f-paese").onchange = () => { $("f-paesehint").textContent = ""; const p = paese($("f-paese").value); if (p) $("f-val").value = p[2]; aggiornaHintEuro(); };
  ["f-desc", "f-nome", "f-luogo", "f-citta", "f-link"].forEach(i => $(i).oninput = aggiornaMaps);
  $("f-citta").addEventListener("input", cittaCambiata);
  ["f-imp", "f-val", "f-data"].forEach(i => $(i).addEventListener("input", aggiornaHintEuro));
  $("f-salva").onclick = () => salva().catch(err => { $("f-msg").className = "msg err"; $("f-msg").textContent = "Errore: " + err.message; });
  $("f-annulla").onclick = () => { svuotaModulo(); disegnaChips(); };
  $("l-cerca").oninput = disegnaLista;
  $("b-impost").onclick = apriImpostazioni;
  document.querySelectorAll("#r-seg button").forEach(b => b.onclick = () => { STATO.periodo = b.dataset.p; document.querySelectorAll("#r-seg button").forEach(x => x.setAttribute("aria-pressed", x === b)); disegnaRiepilogo(); });
  document.querySelectorAll("#r-curr button").forEach(b => b.onclick = () => { STATO.vista = b.dataset.c; document.querySelectorAll("#r-curr button").forEach(x => x.setAttribute("aria-pressed", x === b)); disegnaRiepilogo(); });
  $("r-prev").onclick = () => sposta(-1); $("r-next").onclick = () => sposta(1);

  try { await apriDB(); }
  catch (e) {
    $("avvisi").innerHTML = `<div class="banner err"><span>Archivio non disponibile: ${esc(e.message)}. Le spese NON verrebbero salvate. Su iPhone apri l'app dall'icona sulla Home, non in navigazione privata.</span></div>`;
    $("f-salva").disabled = true; disegnaChips(); return;
  }
  SPESE = await tutte("spese");
  STATO.ultimoBackup = await getMeta("ultimoBackup", null);
  CITTA_IMPARATE = await getMeta("cittaImparate", {});
  const up = await getMeta("ultimoPaese", "IT"); $("f-paese").value = up; $("f-val").value = paese(up)?.[2] || "EUR";
  // chiedo a iOS di non cancellare i dati per liberare spazio
  try { if (navigator.storage?.persist) STATO.persistente = (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) { console.warn(e); }
  disegnaChips(); ridisegna();
  riprovaInAttesa();
  window.addEventListener("online", riprovaInAttesa);
  // funzionamento offline (nell'anteprima dentro Claude non e' disponibile, ed e' normale)
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(e => console.warn("offline non attivo:", e.message));
}
avvio();
