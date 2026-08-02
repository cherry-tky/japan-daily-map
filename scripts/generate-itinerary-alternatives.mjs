import fs from "node:fs/promises";
import vm from "node:vm";

const sourcePath = new URL("../public/japan-daily-map.html", import.meta.url);

function decodeHtml(value) {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

function encodeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function extractArray(source, name, nextDeclaration) {
  const pattern = new RegExp(
    `const ${name} = (\\[[\\s\\S]*?\\]);\\s+const ${nextDeclaration}`,
  );
  const match = source.match(pattern);
  if (!match) throw new Error(`Unable to extract ${name}`);
  return vm.runInNewContext(`(${match[1]})`);
}

const baseHtml = await fs.readFile(sourcePath, "utf8");
const srcdocMatch = baseHtml.match(/data-srcdoc="([\s\S]*?)"><\/iframe>/i);
if (!srcdocMatch) throw new Error("Unable to find the visualization source");

const baseSrcdoc = decodeHtml(srcdocMatch[1]);
const currentDays = extractArray(baseSrcdoc, "days", "stops");
const currentStops = extractArray(baseSrcdoc, "stops", "byId");
const currentSegments = extractArray(
  baseSrcdoc,
  "transportSegments",
  "categoryLabel",
);

const dateByDay = new Map(currentDays.map((day) => [day.id, day.date]));
const day = (id, area, morning, afternoon, evening, eat, practical) => ({
  id,
  date: dateByDay.get(id),
  area,
  morning,
  afternoon,
  evening,
  eat,
  practical,
});

const commonDays = currentDays.filter((item) => item.id <= 6);
const departureDay = currentDays.find((item) => item.id === 22);
const currentDay = (id, newId = id) => ({
  ...currentDays.find((item) => item.id === id),
  id: newId,
  date: dateByDay.get(newId),
});

const osakaArrival = day(
  7,
  "Hakone → Osaka",
  "Petit-déjeuner au ryokan, transfert vers Odawara et Tokaido Shinkansen réservé pour Shin-Osaka.",
  "Déposer les bagages à l’hôtel près de la gare, déjeuner, puis rejoindre Namba et les ruelles de Hozenji sans programme horodaté.",
  "Dotonbori et promenade au bord du canal lorsque la chaleur baisse.",
  "Ekiben dans le train; okonomiyaki ou kushikatsu autour de Namba le soir.",
  "Étape de transfert pendant le week-end d’Obon: réserver le Shinkansen et choisir un hôtel réellement proche de Shin-Osaka ou Osaka Station.",
);

const osakaFullDay = day(
  8,
  "Osaka — château, Nakanoshima et quartiers populaires",
  "Osaka Castle Park tôt, puis château seulement si la file reste raisonnable; sinon poursuivre vers le musée d’Histoire d’Osaka.",
  "Longue pause, puis Nakanoshima pour l’architecture, le musée d’Art de Nakanoshima ou les cafés au bord de l’eau.",
  "Shinsekai et Janjan Yokocho, ou retour à Umeda pour une soirée plus calme.",
  "Takoyaki en collation; déjeuner de udon ou curry; dîner de kushikatsu ou yakiniku.",
  "Le 10 août est un jour férié très fréquenté. Garder une seule visite intérieure prioritaire et faire expédier les grandes valises vers Kaga Onsen.",
);

const osakaToNaoshimaAlt1 = day(
  9,
  "Osaka → Naoshima",
  "Train pour Shin-Osaka, Sanyo Shinkansen vers Okayama, JR Uno Line puis ferry vers Miyanoura.",
  "Installation, œuvres de Miyanoura et Honmura; Art House Project ou ANDO MUSEUM selon les horaires et l’énergie.",
  "Coucher de soleil sur la mer intérieure et dîner réservé au logement.",
  "Déjeuner à emporter pendant le trajet; Aisunao ou restaurant du logement le soir.",
  "Le mardi 11 août suit le jour férié: plusieurs musées de Naoshima ferment ce jour-là. Ne placer aucun billet majeur à l’arrivée.",
);

const osakaToNaoshimaShort = day(
  8,
  "Osaka → Naoshima",
  "Petit-déjeuner près de la gare, puis Shin-Osaka–Okayama en Shinkansen, JR Uno Line et ferry vers Miyanoura.",
  "Installation et premier secteur à Honmura: Art House Project, ANDO MUSEUM ou Naoshima New Museum of Art selon les créneaux disponibles.",
  "Promenade à Miyanoura, bain I♥湯 si ouvert et dîner sans déplacement compliqué.",
  "Déjeuner à emporter pendant le trajet; dîner au logement ou à Miyanoura sur réservation.",
  "Le 10 août est férié et les transports seront chargés. Voyager avec un petit sac et faire envoyer les grandes valises d’Osaka vers Kaga Onsen.",
);

const teshimaHolidayTuesday = day(
  9,
  "Excursion à Teshima",
  "Bateau matinal de Miyanoura vers Ieura, location d’un vélo électrique et créneau réservé au Teshima Art Museum.",
  "Déjeuner à Shima Kitchen, puis Teshima Yokoo House ou une œuvre de Karato avant le bateau retour.",
  "Retour à Naoshima, dîner paisible et préparation de la journée des grands musées.",
  "Shima Kitchen sur réservation ou arrivée tôt; garder eau et collation pour les liaisons insulaires.",
  "Exception utile: après le jour férié du lundi 10 août, Teshima Art Museum ouvre le mardi 11 et ferme le mercredi 12. Réserver ce jour précis.",
);

const naoshimaMuseumsWednesday = day(
  10,
  "Naoshima — musées",
  "Créneau réservé au Chichu Art Museum, puis Lee Ufan Museum et Valley Gallery selon les billets obtenus.",
  "Benesse House Museum, œuvres extérieures et marche côtière; ajouter le Naoshima New Museum of Art seulement si le rythme reste confortable.",
  "Retour au logement, coucher de soleil et dîner sur l’île.",
  "Chichu Café ou Benesse House Museum Café; dîner réservé au logement ou à Miyanoura.",
  "Le mercredi 12 août est la bonne journée pour Naoshima lorsque Teshima ferme. Chichu ferme à 18 h en août 2026, dernière admission à 17 h, mais le billet reste horodaté.",
);

const naoshimaToKaga = day(
  12,
  "Naoshima → Kaga Onsen",
  "Premier ferry pratique vers Uno, JR Uno Line jusqu’à Okayama, puis Shinkansen vers Kyoto et trains via Tsuruga jusqu’à Kagaonsen.",
  "Navette du ryokan, récupération des grandes valises et installation; garder l’après-midi libre pour absorber les correspondances.",
  "Onsen et dîner kaiseki au ryokan si l’arrivée respecte l’heure de service.",
  "Ekiben à Okayama ou Kyoto; dîner inclus au ryokan.",
  "C’est le transfert le plus long de cette alternative. Réserver toutes les sections possibles, quitter Naoshima tôt et confirmer la navette ainsi que l’heure limite du dîner.",
);

const naoshimaToKyoto = day(
  11,
  "Naoshima → Kyoto",
  "Ferry matinal vers Uno, JR Uno Line jusqu’à Okayama puis Sanyo/Tokaido Shinkansen vers Kyoto.",
  "Installation et promenade souple autour de Nishiki Market, Teramachi ou le long de la Kamo selon l’heure et la chaleur.",
  "Gion, Shirakawa et Pontocho après la baisse des températures.",
  "Ekiben pendant le trajet; dîner dans une petite adresse de Gion ou Pontocho réservée à l’avance.",
  "Voyager avec le petit sac; les grandes valises rejoignent directement Kaga Onsen. Conserver une marge entre ferry et train à Uno.",
);

const kyotoFullDay = day(
  12,
  "Kyoto — Higashiyama et Fushimi Inari",
  "Kiyomizu-dera dès l’ouverture, Sannenzaka, Ninenzaka, Yasaka Pagoda et Maruyama Park avant les fortes chaleurs.",
  "Longue pause climatisée, puis un seul second secteur: Nanzen-ji et Philosopher’s Path, ou jardin et thé selon l’énergie.",
  "Fushimi Inari en fin de journée pour parcourir les torii lorsque la température baisse.",
  "Soba ou obanzai à Higashiyama; dîner léger autour de Fushimi ou Kyoto Station.",
  "Vendredi d’Obon: partir tôt, éviter de vouloir tout voir et réserver le dîner si une adresse précise est importante.",
);

const kyotoToKaga = day(
  13,
  "Kyoto → Kaga Onsen",
  "Petit-déjeuner, dernier passage dans un temple proche si souhaité, puis train réservé via Tsuruga vers Kagaonsen.",
  "Navette du ryokan, récupération des grandes valises et installation avant l’heure du thé.",
  "Premier bain, repos et dîner kaiseki au ryokan.",
  "Déjeuner à Kyoto Station ou ekiben; dîner inclus au ryokan.",
  "Le 15 août se situe au cœur d’Obon: réserver les trains, viser une arrivée avant 16 h et confirmer la navette avec le ryokan.",
);

const naoshimaToHikone = day(
  11,
  "Naoshima → Hikone",
  "Premier ferry pratique vers Uno, train pour Okayama, Shinkansen vers Kyoto puis Biwako Line jusqu’à Hikone.",
  "Déposer le petit sac et visiter en priorité Hikone Castle, son musée et le jardin Genkyu-en avant la fermeture.",
  "Yume Kyobashi Castle Road, puis rive du lac Biwa au coucher du soleil si l’énergie le permet.",
  "Ekiben à Okayama ou Kyoto; dîner de bœuf d’Omi à Hikone.",
  "Hôtel près de la gare recommandé. Quitter Naoshima tôt et laisser les grandes valises en livraison datée vers Kaga Onsen.",
);

const hikoneToKaga = day(
  12,
  "Hikone → Kaga Onsen",
  "Promenade matinale courte au château ou au bord du lac, puis train pour Maibara, Tsuruga et Kagaonsen.",
  "Navette du ryokan, récupération des bagages et installation avant l’heure du thé.",
  "Onsen, repos et dîner kaiseki au ryokan.",
  "Déjeuner simple en gare ou dans le train; dîner inclus au ryokan.",
  "Réserver pendant Obon et confirmer la navette. Cette étape reste nettement plus courte que le transfert direct depuis Naoshima.",
);

const kagaFull = (id) => ({
  ...currentDay(14, id),
  area: "Kaga Onsen",
});

const kagaToKanazawa = (id) => day(
  id,
  "Kaga Onsen → Kanazawa",
  "Petit-déjeuner au ryokan, dernier bain puis train court vers Kanazawa et dépôt des bagages à l’hôtel.",
  "Omicho Market, Higashi Chaya, Shima et promenade le long de l’Asanogawa, en adaptant l’ordre aux heures d’ouverture.",
  "Izakaya de produits de la mer et soirée sans programme lourd.",
  "Mori Mori Sushi ou comptoir de fruits de mer à Omicho; Fuwari le soir avec réservation.",
  "Garder cette journée de transfert souple. Si elle tombe un lundi, conserver le 21st Century Museum pour le lendemain.",
);

const kagaToKanazawaSunday = day(
  14,
  "Kaga Onsen → Kanazawa",
  "Petit-déjeuner au ryokan, dernier bain puis train matinal vers Kanazawa et dépôt des bagages à l’hôtel.",
  "21st Century Museum of Contemporary Art en priorité pendant son ouverture dominicale, puis Kanazawa Castle Park ou Kenrokuen selon le créneau obtenu.",
  "Dîner autour de Korinbo ou Katamachi et promenade légère.",
  "Déjeuner simple près du musée; Itaru ou izakaya réservé le soir.",
  "Cette visite dominicale est importante: le musée ferme le lundi, qui sera la seule journée complète restante à Kanazawa dans cette alternative.",
);

const kanazawaMonday = (id) => day(
  id,
  "Kanazawa — quartiers historiques",
  "Kenrokuen dès 7 h et Kanazawa Castle Park avant la chaleur.",
  "Nagamachi Samurai District, Nomura-ke et D.T. Suzuki Museum ou une longue pause autour de Korinbo.",
  "Promenade à Katamachi et dîner de produits de la mer.",
  "Déjeuner de curry de Kanazawa; Itaru ou izakaya réservé le soir.",
  "Le 21st Century Museum ferme le lundi: ne pas le placer aujourd’hui. Réserver les visites intérieures qui restent ouvertes pendant Obon.",
);

const kanazawaArt = (id) => day(
  id,
  "Kanazawa — art et jardin",
  "21st Century Museum of Contemporary Art à l’ouverture pour les expositions payantes réservées.",
  "Higashi Chaya ou Omicho selon ce qui n’a pas encore été vu, puis café ou artisanat autour de Kazuemachi.",
  "Dernier dîner à Kanazawa et préparation du train pour Tokyo.",
  "Déjeuner à Omicho; dîner de sushi ou cuisine kaiseki selon le budget.",
  "Réserver les expositions et le Shinkansen du lendemain; expédier les grandes valises à Tokyo si cela simplifie le trajet.",
);

const kanazawaToTokyo = (id, nights) => day(
  id,
  "Kanazawa → Tokyo",
  "Hokuriku Shinkansen direct vers Tokyo après le petit-déjeuner; déjeuner à emporter pour le train.",
  `Installation pour ${nights} nuits, puis promenade souple entre Nihonbashi, Tokyo Station et Marunouchi.`,
  "Ginza au début de soirée et dîner proche de l’hôtel.",
  "Ekiben dans le train; ramen à Tokyo Station, tonkatsu ou comptoir de sushi le soir.",
  "Pas de changement de train: réserver des places confortables et garder cette journée sans visite horodatée.",
);

const tokyoFourDays = () => [18, 19, 20, 21].map((id) => currentDay(id));
const tokyoFiveDays = () => [
  currentDay(18, 17),
  currentDay(19, 18),
  day(
    19,
    "Tokyo — Tsukiji, Hamarikyu et Ginza",
    "Petit-déjeuner à Tsukiji Outer Market, puis jardins Hamarikyu avant les fortes chaleurs.",
    "Ginza pour l’architecture, les grands magasins et une exposition; poursuivre jusqu’à Marunouchi si l’énergie le permet.",
    "Vue nocturne ou bars de Shinjuku, avec retour en train après le dîner.",
    "Sushi, tamagoyaki et fruits de mer à Tsukiji; tonkatsu ou tempura le soir.",
    "Le vendredi convient bien à Tsukiji et Ginza. Prévoir une pause longue et climatisée en milieu de journée.",
  ),
  day(
    20,
    "Tokyo ouest — Meiji, Daikanyama et Shibuya",
    "Meiji-jingu tôt, puis Harajuku avant l’affluence du samedi.",
    "Omotesando, Daikanyama et promenade le long de la Meguro selon la chaleur; cafés et boutiques de design en chemin.",
    "Shibuya Sky au coucher du soleil si réservé, puis dîner dans l’ouest de Tokyo.",
    "Déjeuner à Daikanyama ou Nakameguro; dîner à Shibuya ou Ebisu.",
    "Réserver Shibuya Sky et commencer tôt: les quartiers de l’ouest seront particulièrement fréquentés le samedi.",
  ),
  day(
    21,
    "Tokyo — journée libre et dernier soir",
    "Choisir une priorité restante: marché aux antiquités, musée, shopping de design ou quartier préféré à revoir.",
    "Pause longue, derniers achats et retour anticipé à l’hôtel pour organiser les bagages.",
    "Dernier dîner japonais réservé dans le quartier qui vous a le plus plu.",
    "Déjeuner spontané; réserver le dîner final à Shibuya, Ginza, Marunouchi ou près de l’hôtel.",
    "Garder cette journée flexible pour la météo, les visites manquées et le repos avant le vol du lendemain.",
  ),
];

const alternativeDays = {
  "alternative-1": [
    ...commonDays,
    osakaArrival,
    osakaFullDay,
    osakaToNaoshimaAlt1,
    currentDay(10),
    currentDay(11),
    naoshimaToKaga,
    kagaFull(13),
    kagaToKanazawaSunday,
    kanazawaMonday(15),
    kanazawaToTokyo(16, 6),
    ...tokyoFiveDays(),
    departureDay,
  ],
  "alternative-2": [
    ...commonDays,
    osakaArrival,
    osakaToNaoshimaShort,
    teshimaHolidayTuesday,
    naoshimaMuseumsWednesday,
    naoshimaToKyoto,
    kyotoFullDay,
    kyotoToKaga,
    kagaFull(14),
    kagaToKanazawa(15),
    currentDay(16),
    kanazawaToTokyo(17, 5),
    ...tokyoFourDays(),
    departureDay,
  ],
  "alternative-3": [
    ...commonDays,
    osakaArrival,
    osakaToNaoshimaShort,
    teshimaHolidayTuesday,
    naoshimaMuseumsWednesday,
    naoshimaToHikone,
    hikoneToKaga,
    kagaFull(13),
    kagaToKanazawa(14),
    kanazawaMonday(15),
    kanazawaArt(16),
    kanazawaToTokyo(17, 5),
    ...tokyoFourDays(),
    departureDay,
  ],
};

const stopById = new Map(currentStops.map((stop) => [stop.id, stop]));
const cloneStop = (id, changes = {}) => ({ ...stopById.get(id), ...changes });
const osakaStop = (dayIds, meta) => ({
  id: "osaka",
  name: "Osaka",
  mapName: "3 Osaka",
  order: 3,
  category: "base",
  coordinates: [135.5023, 34.6937],
  meta,
  note: "Cuisine populaire, Dotonbori, Nakanoshima et une étape ferroviaire simple entre Hakone et la mer intérieure.",
  dayIds,
  dx: -10,
  dy: 17,
  anchor: "end",
});

function sharedStops() {
  return [
    cloneStop("hkg-airport"),
    cloneStop("hong-kong"),
    cloneStop("narita"),
    cloneStop("hakone"),
  ];
}

const tailStops = () => [cloneStop("tokyo-airport")];

const alternativeStops = {
  "alternative-1": [
    ...sharedStops(),
    osakaStop([7, 8, 9], "2 nuits • Jours 7–9"),
    cloneStop("uno", { meta: "Correspondance ferry • Jours 9 et 12", dayIds: [9, 12] }),
    cloneStop("naoshima", { meta: "3 nuits • Jours 9–12", dayIds: [9, 10, 11, 12] }),
    cloneStop("teshima", { meta: "Excursion • Jour 11", dayIds: [11] }),
    cloneStop("kaga", { mapName: "5 Kaga Onsen", order: 5, meta: "2 nuits • Jours 12–14", dayIds: [12, 13, 14] }),
    cloneStop("kanazawa", { mapName: "6 Kanazawa", order: 6, meta: "2 nuits • Jours 14–16", dayIds: [14, 15, 16] }),
    cloneStop("tokyo", { mapName: "7 Tokyo", order: 7, meta: "6 nuits • Jours 16–22", note: "Cinq journées complètes à Tokyo, avec une journée libre supplémentaire pour la météo, les musées ou les achats.", dayIds: [16, 17, 18, 19, 20, 21, 22] }),
    ...tailStops(),
  ],
  "alternative-2": [
    ...sharedStops(),
    osakaStop([7, 8], "1 nuit • Jours 7–8"),
    cloneStop("uno", { meta: "Correspondance ferry • Jours 8 et 11", dayIds: [8, 11] }),
    cloneStop("naoshima", { meta: "3 nuits • Jours 8–11", dayIds: [8, 9, 10, 11] }),
    cloneStop("teshima", { meta: "Excursion • Jour 9", dayIds: [9] }),
    cloneStop("kyoto", { mapName: "5 Kyoto", order: 5, meta: "2 nuits • Jours 11–13", dayIds: [11, 12, 13], dx: 9, dy: -12, anchor: "start" }),
    cloneStop("kaga", { mapName: "6 Kaga Onsen", order: 6, meta: "2 nuits • Jours 13–15", dayIds: [13, 14, 15] }),
    cloneStop("kanazawa", { mapName: "7 Kanazawa", order: 7, meta: "2 nuits • Jours 15–17", dayIds: [15, 16, 17] }),
    cloneStop("tokyo", { mapName: "8 Tokyo", order: 8, meta: "5 nuits • Jours 17–22", dayIds: [17, 18, 19, 20, 21, 22] }),
    ...tailStops(),
  ],
  "alternative-3": [
    ...sharedStops(),
    osakaStop([7, 8], "1 nuit • Jours 7–8"),
    cloneStop("uno", { meta: "Correspondance ferry • Jours 8 et 11", dayIds: [8, 11] }),
    cloneStop("naoshima", { meta: "3 nuits • Jours 8–11", dayIds: [8, 9, 10, 11] }),
    cloneStop("teshima", { meta: "Excursion • Jour 9", dayIds: [9] }),
    cloneStop("hikone", { mapName: "5 Hikone", order: 5, meta: "1 nuit • Jours 11–12", dayIds: [11, 12] }),
    cloneStop("kaga", { mapName: "6 Kaga Onsen", order: 6, meta: "2 nuits • Jours 12–14", dayIds: [12, 13, 14] }),
    cloneStop("kanazawa", { mapName: "7 Kanazawa", order: 7, meta: "3 nuits • Jours 14–17", note: "Trois nuits pour séparer les quartiers historiques, le jardin et l’art contemporain sans courir.", dayIds: [14, 15, 16, 17] }),
    cloneStop("tokyo", { mapName: "8 Tokyo", order: 8, meta: "5 nuits • Jours 17–22", dayIds: [17, 18, 19, 20, 21, 22] }),
    ...tailStops(),
  ],
};

const segmentById = new Map(currentSegments.map((segment) => [segment.id, segment]));
const segment = (id) => ({ ...segmentById.get(id) });
const commonSegments = () => [
  segment("hong-kong-airport-express"),
  segment("hong-kong-narita-flight"),
  segment("narita-odawara"),
  segment("odawara-hakone"),
];
const islandSegments = () => [segment("uno-naoshima"), segment("naoshima-teshima")];
const finalSegments = () => [
  segment("kaga-local-transfer"),
  segment("kaga-kanazawa"),
  segment("kanazawa-tokyo"),
  segment("tokyo-haneda"),
];

const odawaraOsaka = {
  id: "odawara-osaka",
  mode: "train",
  label: "Tokaido Shinkansen • Odawara → Shin-Osaka",
  origin: "Odawara Station",
  destination: "Shin-Osaka Station",
  travelMode: "transit",
  coordinates: [[139.1558, 35.2564], [138.9126, 35.1268], [138.389, 34.9717], [138.0158, 34.7696], [137.734, 34.7037], [137.3827, 34.7628], [136.8815, 35.1709], [136.6857, 35.3155], [136.289, 35.314], [135.7588, 34.9858], [135.5023, 34.6937]],
};
const osakaUno = {
  id: "osaka-uno",
  mode: "train",
  label: "Sanyo Shinkansen et JR Uno Line • Osaka → Okayama → Uno",
  origin: "Shin-Osaka Station",
  destination: "Uno Station, Okayama",
  travelMode: "transit",
  coordinates: [[135.5023, 34.6937], [135.196, 34.707], [134.691, 34.827], [133.9195, 34.6666], [133.825, 34.577], [133.9531, 34.4948]],
};
const unoKaga = {
  id: "uno-kaga",
  mode: "train",
  label: "JR, Shinkansen et Hokuriku • Uno → Okayama → Kyoto/Tsuruga → Kagaonsen",
  origin: "Uno Station, Okayama",
  destination: "Kagaonsen Station",
  travelMode: "transit",
  coordinates: [[133.9531, 34.4948], [133.825, 34.577], [133.9195, 34.6666], [134.691, 34.827], [135.196, 34.707], [135.7588, 34.9858], [136.103, 35.123], [136.1718, 35.904], [136.223, 36.0615], [136.235, 36.214], [136.352, 36.32]],
};
const unoKyoto = {
  ...segment("kyoto-uno"),
  id: "uno-kyoto",
  label: "JR Uno Line et Sanyo/Tokaido Shinkansen • Uno → Okayama → Kyoto",
  origin: "Uno Station, Okayama",
  destination: "Kyoto Station",
  coordinates: [...segment("kyoto-uno").coordinates].reverse(),
};
const kyotoKaga = {
  id: "kyoto-kaga",
  mode: "train",
  label: "Limited Express et Hokuriku Shinkansen • Kyoto → Tsuruga → Kagaonsen",
  origin: "Kyoto Station",
  destination: "Kagaonsen Station",
  travelMode: "transit",
  coordinates: [[135.7681, 35.0116], [135.864, 35.003], [135.962, 35.022], [136.103, 35.123], [136.1718, 35.904], [136.223, 36.0615], [136.235, 36.214], [136.352, 36.32]],
};

const alternativeSegments = {
  "alternative-1": [...commonSegments(), odawaraOsaka, osakaUno, ...islandSegments(), unoKaga, ...finalSegments()],
  "alternative-2": [...commonSegments(), odawaraOsaka, osakaUno, ...islandSegments(), unoKyoto, kyotoKaga, ...finalSegments()],
  "alternative-3": [...commonSegments(), odawaraOsaka, osakaUno, ...islandSegments(), segment("uno-hikone"), segment("hikone-kaga-station"), ...finalSegments()],
};

const configs = [
  {
    key: "alternative-1",
    slug: "japan-alternative-1",
    title: "Alternative 1 — Osaka et 6 nuits à Tokyo",
    eyebrow: "Alternative 1 • 22 jours • 2 voyageurs",
    heading: "Osaka et six nuits à Tokyo, jour par jour",
    routeIds: ["hkg-airport", "hong-kong", "hkg-airport", "narita", "hakone", "osaka", "uno", "naoshima", "uno", "kaga", "kanazawa", "tokyo", "tokyo-airport"],
  },
  {
    key: "alternative-2",
    slug: "japan-alternative-2",
    title: "Alternative 2 — Osaka, Naoshima et Kyoto",
    eyebrow: "Alternative 2 • 22 jours • 2 voyageurs",
    heading: "Osaka, Naoshima et Kyoto, jour par jour",
    routeIds: ["hkg-airport", "hong-kong", "hkg-airport", "narita", "hakone", "osaka", "uno", "naoshima", "uno", "kyoto", "kaga", "kanazawa", "tokyo", "tokyo-airport"],
  },
  {
    key: "alternative-3",
    slug: "japan-alternative-3",
    title: "Alternative 3 — Osaka, Hikone et trois nuits à Kanazawa",
    eyebrow: "Alternative 3 • 22 jours • 2 voyageurs",
    heading: "Osaka, Hikone et Kanazawa, jour par jour",
    routeIds: ["hkg-airport", "hong-kong", "hkg-airport", "narita", "hakone", "osaka", "uno", "naoshima", "uno", "hikone", "kaga", "kanazawa", "tokyo", "tokyo-airport"],
  },
];

function replaceArray(source, name, nextDeclaration, value) {
  const startToken = `  const ${name} = [`;
  const nextToken = `  const ${nextDeclaration}`;
  const start = source.indexOf(startToken);
  const next = source.indexOf(nextToken, start + startToken.length);
  if (start < 0 || next < 0) throw new Error(`Unable to replace ${name}`);
  return `${source.slice(0, start)}  const ${name} = ${JSON.stringify(value, null, 2)};\n\n${source.slice(next)}`;
}

for (const config of configs) {
  let srcdoc = baseSrcdoc
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${config.title}</title>`)
    .replace(
      /<div class="sidebar-eyebrow">[\s\S]*?<\/div>/,
      `<div class="sidebar-eyebrow">${config.eyebrow}</div>`,
    )
    .replace(/<h1>[\s\S]*?<\/h1>/, `<h1>${config.heading}</h1>`);

  srcdoc = replaceArray(srcdoc, "days", "stops", alternativeDays[config.key]);
  srcdoc = replaceArray(srcdoc, "stops", "byId", alternativeStops[config.key]);
  srcdoc = srcdoc.replace(
    /  const routeIds = \[[^\n]+\];/,
    `  const routeIds = ${JSON.stringify(config.routeIds)};`,
  );
  srcdoc = replaceArray(
    srcdoc,
    "transportSegments",
    "categoryLabel",
    alternativeSegments[config.key],
  );

  let page = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${config.title}</title>`)
    .replace(
      /title="japan-daily-map\.html"/,
      `title="${config.slug}.html"`,
    )
    .replace(
      /data-srcdoc="[\s\S]*?"><\/iframe>/i,
      `data-srcdoc="${encodeHtml(srcdoc)}"></iframe>`,
    )
    .replaceAll(' aria-current="page"', "")
    .replace(
      `data-route="${config.key}"`,
      `data-route="${config.key}" aria-current="page"`,
    );

  await fs.writeFile(new URL(`../public/${config.slug}.html`, import.meta.url), page);
}
