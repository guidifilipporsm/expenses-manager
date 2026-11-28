// Expenses Manager — AGGIUNTA (28/11): elenco città → paese, tutto dentro l'app (nessuna richiesta esterna).
// Nomi in italiano, inglese e lingua locale, separati da virgola; si confrontano senza maiuscole e senza accenti.
// Le città che non sono qui l'app le impara: quando salvi una spesa ricorda città → paese scelto.
// Città con lo stesso nome in paesi diversi (es. Córdoba) sono escluse apposta.
const CITTA_PAESE = {
  IT: "roma, rome, milano, milan, torino, turin, napoli, naples, firenze, florence, venezia, venice, bologna, genova, genoa, verona, pisa, bergamo, brescia, monza, imola, mugello, scarperia, misano, misano adriatico, rimini, riccione, cattolica, pesaro, ravenna, modena, maranello, parma, reggio emilia, padova, padua, trieste, bari, palermo, catania, cagliari, vallelunga, como, varese, vicenza, treviso, udine, lucca, siena, perugia, ancona, pescara",
  SM: "san marino, serravalle, borgo maggiore, dogana, domagnano, fiorentino, acquaviva, chiesanuova, faetano, montegiardino",
  ES: "madrid, barcellona, barcelona, valencia, cheste, siviglia, sevilla, seville, jerez, jerez de la frontera, malaga, granada, bilbao, saragozza, zaragoza, alcaniz, aragon, montmelo, palma, palma de mallorca, ibiza, alicante, san sebastian, donostia, pamplona, salamanca, toledo",
  FR: "parigi, paris, le mans, lione, lyon, marsiglia, marseille, nizza, nice, magny-cours, magny cours, nevers, le castellet, tolone, toulon, bordeaux, tolosa, toulouse, lille, strasburgo, strasbourg, nantes, montpellier, cannes, reims, digione, dijon",
  MC: "montecarlo, monte carlo, principato di monaco", // "Monaco" da solo no: in italiano spesso vuol dire Monaco di Baviera
  NL: "amsterdam, assen, rotterdam, l'aia, den haag, the hague, utrecht, eindhoven, zandvoort, groningen, haarlem, leida, leiden",
  DE: "berlino, berlin, monaco di baviera, munchen, munich, amburgo, hamburg, francoforte, frankfurt, colonia, koln, cologne, stoccarda, stuttgart, hohenstein-ernstthal, hohenstein ernstthal, sachsenring, lipsia, leipzig, dresda, dresden, chemnitz, norimberga, nurnberg, nuremberg, nurburg, nurburgring, hockenheim, dusseldorf, hannover",
  AT: "vienna, wien, spielberg, graz, salisburgo, salzburg, innsbruck, linz, knittelfeld, zeltweg, judenburg, klagenfurt",
  PT: "lisbona, lisboa, lisbon, porto, oporto, portimao, faro, albufeira, lagos, estoril, cascais, braga, coimbra",
  CZ: "praga, praha, prague, brno, ostrava, plzen, pilsen, ceske budejovice, olomouc",
  GB: "londra, london, silverstone, towcester, northampton, milton keynes, birmingham, manchester, liverpool, edimburgo, edinburgh, glasgow, oxford, cambridge, brighton, donington, castle donington, derby, nottingham, leeds, bristol, brackley, woking",
  US: "new york, nyc, los angeles, austin, las vegas, miami, san francisco, chicago, houston, dallas, indianapolis, daytona, daytona beach, orlando, boston, washington, seattle, laguna seca, monterey, san diego, elkhart lake, watkins glen, atlanta, nashville, detroit, long beach",
  BR: "san paolo, sao paulo, rio de janeiro, brasilia, goiania, interlagos, belo horizonte, curitiba, salvador, fortaleza",
  AR: "buenos aires, termas de rio hondo, rio hondo, santiago del estero, tucuman, mendoza, rosario, mar del plata, ushuaia",
  MY: "kuala lumpur, sepang, putrajaya, penang, george town, johor bahru, malacca, melaka, kota kinabalu",
  TH: "bangkok, buriram, phuket, chiang mai, pattaya, krabi, koh samui, hua hin",
  ID: "giacarta, jakarta, bali, denpasar, mandalika, lombok, kuta, surabaya, ubud, seminyak, canggu, nusa dua",
  JP: "tokyo, osaka, kyoto, motegi, haga, utsunomiya, suzuka, nagoya, yokohama, hiroshima, sapporo, fukuoka, nara, kobe",
  AU: "sydney, melbourne, phillip island, cowes, brisbane, perth, adelaide, gold coast, canberra, hobart, darwin, cairns",
  QA: "doha, lusail, al wakrah",
  AE: "dubai, abu dhabi, yas island, sharjah, ajman",
  SA: "riad, riyadh, gedda, jeddah, mecca, medina, dammam, al khobar",
  TR: "istanbul, ankara, smirne, izmir, antalya, bodrum",
  CH: "zurigo, zurich, ginevra, geneve, geneva, basilea, basel, berna, bern, lugano, losanna, lausanne, lucerna, luzern, lucerne, st. moritz, st moritz, davos, zermatt",
  SG: "singapore, singapura",
  HK: "hong kong, hongkong, kowloon",
  HU: "budapest, balatonfokajar, mogyorod, hungaroring, debrecen",
  CA: "toronto, montreal, vancouver, calgary, ottawa, quebec city, niagara falls",
  MX: "citta del messico, ciudad de mexico, mexico city, cdmx, guadalajara, cancun, monterrey"
};
// Toglie maiuscole, accenti e spazi doppi: "Portimão " → "portimao"
const normCitta = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const INDICE_CITTA = {};
for (const [p, s] of Object.entries(CITTA_PAESE)) s.split(",").forEach(n => { const k = normCitta(n); if (k) INDICE_CITTA[k] = p; });
