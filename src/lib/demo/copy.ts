/**
 * Demo product copy in NL / EN / DE / FR / RU.
 * Descriptions are composed from each product's actual specifications, so the text never
 * claims anything the data does not contain. Replace with the client's own copy in the admin.
 */
import type { Locale, LocalizedText } from "@/lib/i18n/config";
import { formatAttrValue as fv } from "@/lib/catalog/attributes";

type T = Record<Locale, string>;
const t = (en: string, nl: string, de: string, fr: string, ru: string): T => ({ en, nl, de, fr, ru });

export const taglines = {
  control: t(
    "Surgical precision for players who build points with placement.",
    "Chirurgische precisie voor spelers die punten opbouwen met plaatsing.",
    "Chirurgische Präzision für Spieler, die Punkte über Platzierung aufbauen.",
    "Une précision chirurgicale pour construire le point par le placement.",
    "Хирургическая точность для тех, кто строит розыгрыш на размещении.",
  ),
  spin: t(
    "An open pattern that grabs the ball and sends it heavy.",
    "Een open patroon dat de bal vastpakt en zwaar laat landen.",
    "Ein offenes Saitenbild, das den Ball greift und schwer macht.",
    "Un plan de cordage ouvert qui accroche la balle et la rend lourde.",
    "Открытая схема струн цепляет мяч и делает его тяжёлым.",
  ),
  power: t(
    "Effortless depth from a stable, forgiving frame.",
    "Moeiteloze lengte uit een stabiel, vergevingsgezind frame.",
    "Mühelose Länge aus einem stabilen, fehlerverzeihenden Rahmen.",
    "De la profondeur sans effort grâce à un cadre stable et tolérant.",
    "Глубокие удары без усилий благодаря стабильной, прощающей раме.",
  ),
  comfort: t(
    "Arm-friendly feel and a generous sweet spot.",
    "Armvriendelijk gevoel en een royale sweet spot.",
    "Armschonendes Gefühl und ein großer Sweetspot.",
    "Un toucher qui préserve le bras et un sweet spot généreux.",
    "Бережёт руку и прощает ошибки большим «сладким пятном».",
  ),
  tour: t(
    "Tour-level mass and stability for full, fast swings.",
    "Massa en stabiliteit op toernooiniveau voor volle, snelle slagen.",
    "Turnier-Masse und Stabilität für volle, schnelle Schläge.",
    "Masse et stabilité de niveau compétition pour des frappes amples.",
    "Турнирная масса и стабильность для полных быстрых замахов.",
  ),
  light: t(
    "Light, quick and easy to swing — built to learn fast.",
    "Licht, snel en makkelijk te zwaaien — gemaakt om snel te leren.",
    "Leicht, schnell und einfach zu schwingen — gemacht, um schnell zu lernen.",
    "Légère, vive et facile à manier — pensée pour progresser vite.",
    "Лёгкая, быстрая и послушная — чтобы быстро прогрессировать.",
  ),
  ballMatch: t(
    "Consistent bounce and felt that lasts the whole match.",
    "Constante sprong en vilt dat de hele wedstrijd meegaat.",
    "Konstanter Absprung und Filz, der das ganze Match hält.",
    "Rebond régulier et feutre qui tient tout le match.",
    "Стабильный отскок и сукно, которого хватает на весь матч.",
  ),
  ballClay: t(
    "Tuned for clay: felt that resists fluffing and stays fast.",
    "Afgestemd op gravel: vilt dat niet pluist en snel blijft.",
    "Für Sand abgestimmt: Filz, der nicht aufquillt und schnell bleibt.",
    "Conçue pour la terre battue : un feutre qui ne gonfle pas.",
    "Создан для грунта: сукно не распушается, мяч остаётся быстрым.",
  ),
  ballTraining: t(
    "Pressureless durability for drills, baskets and ball machines.",
    "Drukloze duurzaamheid voor oefeningen, ballenmanden en ballenmachines.",
    "Drucklose Langlebigkeit für Training, Ballkörbe und Ballmaschinen.",
    "Durabilité sans pression pour les exercices et les lance-balles.",
    "Безнапорная долговечность для тренировок, корзин и пушек.",
  ),
  ballJunior: t(
    "Slower stage 2 balls so young players rally sooner.",
    "Tragere stage 2-ballen zodat jonge spelers sneller kunnen rallyen.",
    "Langsamere Stage-2-Bälle für frühere Ballwechsel.",
    "Des balles stage 2 plus lentes pour échanger plus tôt.",
    "Медленные мячи stage 2 — дети быстрее начинают держать розыгрыш.",
  ),
  shoeClay: t(
    "Full herringbone outsole for controlled slides on clay.",
    "Volledige visgraatzool voor gecontroleerd glijden op gravel.",
    "Fischgrät-Sohle für kontrolliertes Rutschen auf Sand.",
    "Semelle chevrons intégrale pour glisser en contrôle sur terre battue.",
    "Подошва «ёлочка» для контролируемых скольжений по грунту.",
  ),
  shoeAllCourt: t(
    "Lateral stability and a durable outsole for every surface.",
    "Laterale stabiliteit en een duurzame zool voor elke ondergrond.",
    "Seitliche Stabilität und eine langlebige Sohle für jeden Belag.",
    "Stabilité latérale et semelle durable pour toutes les surfaces.",
    "Боковая устойчивость и износостойкая подошва для любого покрытия.",
  ),
  shoeLight: t(
    "Low weight and quick response for first-step speed.",
    "Laag gewicht en directe respons voor een snelle eerste stap.",
    "Geringes Gewicht und direkte Reaktion für den ersten Schritt.",
    "Légèreté et réactivité pour un premier pas explosif.",
    "Малый вес и мгновенный отклик для быстрого первого шага.",
  ),
  shoeJunior: t(
    "Supportive and durable for growing players.",
    "Ondersteunend en duurzaam voor groeiende spelers.",
    "Stützend und robust für junge Spieler im Wachstum.",
    "Maintien et durabilité pour les joueurs en pleine croissance.",
    "Поддержка и прочность для растущих игроков.",
  ),
  apparel: t(
    "Breathable, quick-drying fabric that moves with you.",
    "Ademende, sneldrogende stof die met je meebeweegt.",
    "Atmungsaktives, schnell trocknendes Material, das jede Bewegung mitgeht.",
    "Une matière respirante à séchage rapide qui suit chaque mouvement.",
    "Дышащая быстросохнущая ткань, которая двигается вместе с вами.",
  ),
  layer: t(
    "A light thermal layer for warm-ups and cool evening sessions.",
    "Een lichte thermische laag voor de opwarming en frisse avonden.",
    "Eine leichte Wärmeschicht für das Aufwärmen und kühle Abende.",
    "Une couche thermique légère pour l’échauffement et les soirées fraîches.",
    "Лёгкий утепляющий слой для разминки и прохладных вечеров.",
  ),
  bagTour: t(
    "Thermal-lined compartments that protect strings and frames.",
    "Thermisch gevoerde vakken die snaren en frames beschermen.",
    "Thermofächer, die Saiten und Rahmen schützen.",
    "Des compartiments isothermes qui protègent cordages et cadres.",
    "Термоотделения защищают струны и рамы.",
  ),
  backpack: t(
    "Everything for a session, with a protected racket sleeve.",
    "Alles voor een sessie, met een beschermd racketvak.",
    "Alles für eine Session, mit geschütztem Schlägerfach.",
    "Tout pour une séance, avec un compartiment raquette protégé.",
    "Всё для тренировки и защищённое отделение для ракетки.",
  ),
  stringPoly: t(
    "Crisp control and bite for full swings.",
    "Strakke controle en grip voor volle slagen.",
    "Präzise Kontrolle und Biss für volle Schläge.",
    "Contrôle net et accroche pour les frappes amples.",
    "Чёткий контроль и «зацеп» для полных замахов.",
  ),
  stringMulti: t(
    "Soft, lively and kind to the arm.",
    "Zacht, levendig en vriendelijk voor de arm.",
    "Weich, lebendig und armschonend.",
    "Souple, vivant et doux pour le bras.",
    "Мягкая, «живая» и бережная к руке.",
  ),
  gripTacky: t(
    "Tacky feel for a secure, connected hold.",
    "Kleverig gevoel voor een stevige grip.",
    "Haftendes Gefühl für sicheren Halt.",
    "Un toucher collant pour une tenue sûre.",
    "Липкая намотка для уверенного хвата.",
  ),
  gripDry: t(
    "Absorbent dry feel for hot, humid matches.",
    "Absorberend droog gevoel voor warme, vochtige wedstrijden.",
    "Saugfähiges, trockenes Gefühl für heiße, feuchte Matches.",
    "Toucher sec et absorbant pour les matchs chauds et humides.",
    "Сухая впитывающая намотка для жарких влажных матчей.",
  ),
  gripCushion: t(
    "Cushioned base grip that softens every impact.",
    "Gedempte basisgrip die elke impact verzacht.",
    "Gedämpftes Basisband, das jeden Treffer abfedert.",
    "Grip de base amorti qui adoucit chaque impact.",
    "Амортизирующая базовая намотка смягчает каждый удар.",
  ),
  cap: t(
    "Lightweight shade with a sweat-wicking band.",
    "Lichte schaduw met een zweetabsorberende band.",
    "Leichter Sonnenschutz mit schweißableitendem Band.",
    "Une ombre légère avec bandeau anti-transpiration.",
    "Лёгкая защита от солнца с влагоотводящей лентой.",
  ),
  band: t(
    "Soft terry that keeps sweat away from your grip.",
    "Zachte badstof die zweet weghoudt van je grip.",
    "Weicher Frottee, der Schweiß vom Griff fernhält.",
    "Un éponge douce qui éloigne la transpiration du grip.",
    "Мягкая махровая ткань не даёт поту попасть на ручку.",
  ),
  dampener: t(
    "Quietens string vibration for a cleaner feel.",
    "Dempt snaartrillingen voor een zuiverder gevoel.",
    "Dämpft Saitenvibrationen für ein klareres Gefühl.",
    "Atténue les vibrations du cordage pour un toucher plus net.",
    "Гасит вибрацию струн для более чистого ощущения.",
  ),
  socks: t(
    "Targeted cushioning and blister protection.",
    "Gerichte demping en bescherming tegen blaren.",
    "Gezielte Polsterung und Blasenschutz.",
    "Amorti ciblé et protection contre les ampoules.",
    "Точечная амортизация и защита от мозолей.",
  ),
  padelPower: t(
    "Diamond-shaped power for the smash.",
    "Diamantvormige power voor de smash.",
    "Diamant-Power für den Smash.",
    "La puissance d’une forme diamant pour le smash.",
    "Мощь ромбовидной формы для смэша.",
  ),
  padelControl: t(
    "Round-shaped control and a forgiving sweet spot.",
    "Ronde controle en een vergevingsgezinde sweet spot.",
    "Runde Kontrolle und ein fehlerverzeihender Sweetspot.",
    "Le contrôle d’une forme ronde et un sweet spot tolérant.",
    "Круглая форма — контроль и прощающее «сладкое пятно».",
  ),
  padelHybrid: t(
    "Teardrop balance between control and attack.",
    "Druppelvormige balans tussen controle en aanval.",
    "Tropfenform: Balance zwischen Kontrolle und Angriff.",
    "La goutte : l’équilibre entre contrôle et attaque.",
    "Каплевидная форма — баланс контроля и атаки.",
  ),
  padelBalls: t(
    "Lively padel balls with consistent pressure.",
    "Levendige padelballen met constante druk.",
    "Lebendige Padelbälle mit konstantem Druck.",
    "Des balles de padel vives à pression constante.",
    "Живые мячи для падела со стабильным давлением.",
  ),
  padelBag: t(
    "A structured padel bag with a thermal racket compartment.",
    "Een stevige padeltas met thermisch racketvak.",
    "Eine formstabile Padeltasche mit Thermofach.",
    "Un sac de padel structuré avec compartiment isotherme.",
    "Каркасная сумка для падела с термоотделением.",
  ),
  junior: t(
    "Sized for small hands, built for big progress.",
    "Op maat van kleine handen, gemaakt voor grote vooruitgang.",
    "Für kleine Hände gemacht, für große Fortschritte gebaut.",
    "Taillée pour les petites mains, pensée pour de grands progrès.",
    "Для маленьких рук и больших успехов.",
  ),
} as const;

export type Archetype = keyof typeof taglines;

type P = { name: string; specs: Record<string, unknown> };
type Builder = (p: P) => string;

const balanceText: Record<string, T> = {
  headlight: t(
    "The head-light balance keeps it quick through the hitting zone and at the net.",
    "De koplichte balans houdt het racket snel door de raakzone en aan het net.",
    "Die grifflastige Balance macht ihn schnell im Treffbereich und am Netz.",
    "L’équilibre léger en tête la rend vive dans la zone de frappe et au filet.",
    "Лёгкая голова делает ракетку быстрой в зоне удара и у сетки.",
  ),
  even: t(
    "The even balance blends stability with easy manoeuvrability.",
    "De neutrale balans combineert stabiliteit met wendbaarheid.",
    "Die ausgewogene Balance verbindet Stabilität mit Handlichkeit.",
    "L’équilibre neutre allie stabilité et maniabilité.",
    "Нейтральный баланс сочетает стабильность и манёвренность.",
  ),
  headheavy: t(
    "The head-heavy balance adds plow-through on every swing.",
    "De kopzware balans geeft extra doorslag bij elke slag.",
    "Die kopflastige Balance sorgt für Durchschlagskraft.",
    "L’équilibre lourd en tête apporte de la puissance à chaque frappe.",
    "Тяжёлая голова добавляет инерции каждому удару.",
  ),
};

const builders: Record<string, Record<Locale, Builder>> = {
  racket: {
    en: ({ name, specs: s }) =>
      `${name} pairs a ${s.headSize} in² head with ${s.weight} g (unstrung) and a ${s.stringPattern} string pattern. ${balanceText[String(s.balanceType)]?.en ?? ""} If you are between two grip sizes, choose the smaller one — it is easy to build up with an overgrip.`,
    nl: ({ name, specs: s }) =>
      `${name} combineert een kop van ${s.headSize} in² met ${s.weight} g (onbespannen) en een ${s.stringPattern}-besnaringspatroon. ${balanceText[String(s.balanceType)]?.nl ?? ""} Twijfel je tussen twee gripmaten, kies dan de kleinste — die maak je makkelijk dikker met een overgrip.`,
    de: ({ name, specs: s }) =>
      `${name} kombiniert eine Kopfgröße von ${s.headSize} in² mit ${s.weight} g (unbesaitet) und einem ${s.stringPattern}-Saitenbild. ${balanceText[String(s.balanceType)]?.de ?? ""} Wenn Sie zwischen zwei Griffstärken liegen, wählen Sie die kleinere — mit einem Overgrip lässt sie sich leicht verstärken.`,
    fr: ({ name, specs: s }) =>
      `${name} associe un tamis de ${s.headSize} in² à ${s.weight} g (non cordée) et un plan de cordage ${s.stringPattern}. ${balanceText[String(s.balanceType)]?.fr ?? ""} Si vous hésitez entre deux tailles de manche, prenez la plus petite : un surgrip permet de l’épaissir facilement.`,
    ru: ({ name, specs: s }) =>
      `${name}: голова ${s.headSize} in², вес ${s.weight} г без струн и схема ${s.stringPattern}. ${balanceText[String(s.balanceType)]?.ru ?? ""} Если сомневаетесь между двумя размерами ручки, берите меньший — его легко увеличить овергрипом.`,
  },
  junior: {
    en: ({ name, specs: s }) =>
      `${name} is ${s.juniorLength}″ long and weighs ${s.weight} g — recommended for ages ${s.age}. The right length lets young players swing freely and develop clean technique.`,
    nl: ({ name, specs: s }) =>
      `${name} is ${s.juniorLength}″ lang en weegt ${s.weight} g — aanbevolen voor ${s.age} jaar. De juiste lengte laat jonge spelers vrij zwaaien en een zuivere techniek ontwikkelen.`,
    de: ({ name, specs: s }) =>
      `${name} ist ${s.juniorLength}″ lang und wiegt ${s.weight} g — empfohlen für ${s.age} Jahre. Die richtige Länge lässt junge Spieler frei schwingen und saubere Technik entwickeln.`,
    fr: ({ name, specs: s }) =>
      `${name} mesure ${s.juniorLength}″ et pèse ${s.weight} g — conseillée pour les ${s.age} ans. La bonne longueur permet aux jeunes de frapper librement et de construire une technique propre.`,
    ru: ({ name, specs: s }) =>
      `${name}: длина ${s.juniorLength}″, вес ${s.weight} г — для возраста ${s.age} лет. Правильная длина позволяет ребёнку свободно замахиваться и ставить чистую технику.`,
  },
  balls: {
    en: ({ name, specs: s }) =>
      `${name} — ${s.ballsPerTube ? `${s.ballsPerTube} balls per tube, ` : ""}${s.ballType === "pressureless" ? "pressureless construction that keeps its bounce over time" : "pressurised for a lively, consistent bounce"}. Buy a single tube or save on larger packs.`,
    nl: ({ name, specs: s }) =>
      `${name} — ${s.ballsPerTube ? `${s.ballsPerTube} ballen per koker, ` : ""}${s.ballType === "pressureless" ? "drukloze constructie die haar sprong lang behoudt" : "met druk voor een levendige, constante sprong"}. Koop één koker of bespaar met grotere verpakkingen.`,
    de: ({ name, specs: s }) =>
      `${name} — ${s.ballsPerTube ? `${s.ballsPerTube} Bälle pro Dose, ` : ""}${s.ballType === "pressureless" ? "drucklose Bauweise, die ihren Absprung lange behält" : "mit Druck für einen lebendigen, konstanten Absprung"}. Einzeln oder günstiger im größeren Pack.`,
    fr: ({ name, specs: s }) =>
      `${name} — ${s.ballsPerTube ? `${s.ballsPerTube} balles par tube, ` : ""}${s.ballType === "pressureless" ? "construction sans pression qui garde son rebond dans le temps" : "pressurisées pour un rebond vif et régulier"}. À l’unité ou en lot plus avantageux.`,
    ru: ({ name, specs: s }) =>
      `${name} — ${s.ballsPerTube ? `${s.ballsPerTube} мяча в тубе, ` : ""}${s.ballType === "pressureless" ? "безнапорная конструкция долго сохраняет отскок" : "напорные мячи с живым стабильным отскоком"}. Одна туба или выгоднее — упаковкой.`,
  },
  shoes: {
    en: ({ name, specs: s }) =>
      `${name} weighs about ${s.shoeWeight} g in EU 42 with a ${s.drop} mm drop. Sizes are EU; if you wear thick tennis socks or play long matches, consider half a size up.`,
    nl: ({ name, specs: s }) =>
      `${name} weegt ongeveer ${s.shoeWeight} g in maat 42 met een drop van ${s.drop} mm. Maten zijn EU; draag je dikke tennissokken of speel je lange wedstrijden, overweeg dan een halve maat groter.`,
    de: ({ name, specs: s }) =>
      `${name} wiegt rund ${s.shoeWeight} g in EU 42 bei ${s.drop} mm Sprengung. EU-Größen; bei dicken Tennissocken oder langen Matches eine halbe Größe größer wählen.`,
    fr: ({ name, specs: s }) =>
      `${name} pèse environ ${s.shoeWeight} g en 42 avec un drop de ${s.drop} mm. Pointures EU ; avec des chaussettes épaisses ou pour de longs matchs, pensez à prendre une demi-pointure au-dessus.`,
    ru: ({ name, specs: s }) =>
      `${name} весит около ${s.shoeWeight} г в размере EU 42, перепад ${s.drop} мм. Размеры европейские; если носите толстые носки или играете долгие матчи, возьмите на полразмера больше.`,
  },
  apparel: {
    en: ({ name, specs: s }) => `${name}: ${fv("fabric", s.fabric, "en").toLowerCase()}, ${fv("fit", s.fit, "en").toLowerCase()} fit. Wash cold and skip the tumble dryer to keep the fabric performing.`,
    nl: ({ name, specs: s }) => `${name}: ${fv("fabric", s.fabric, "nl").toLowerCase()}, pasvorm ${fv("fit", s.fit, "nl").toLowerCase()}. Koud wassen en niet in de droogkast, zodat de stof blijft presteren.`,
    de: ({ name, specs: s }) => `${name}: ${fv("fabric", s.fabric, "de")}, Passform ${fv("fit", s.fit, "de").toLowerCase()}. Kalt waschen, nicht in den Trockner, damit das Material seine Funktion behält.`,
    fr: ({ name, specs: s }) => `${name} : ${fv("fabric", s.fabric, "fr").toLowerCase()}, coupe ${fv("fit", s.fit, "fr").toLowerCase()}. Lavage à froid, sans sèche-linge, pour préserver la matière.`,
    ru: ({ name, specs: s }) => `${name}: ${fv("fabric", s.fabric, "ru").toLowerCase()}, посадка ${fv("fit", s.fit, "ru").toLowerCase()}. Стирайте в холодной воде без сушильной машины, чтобы ткань сохраняла свойства.`,
  },
  bags: {
    en: ({ name, specs: s }) =>
      `${name} ${s.bagType === "backpack" ? `holds ${s.capacity} rackets in a padded sleeve` : `carries up to ${s.capacity} rackets`}, with a ${s.volume} L main volume for shoes, clothes and balls.`,
    nl: ({ name, specs: s }) =>
      `${name} ${s.bagType === "backpack" ? `houdt ${s.capacity} rackets in een gevoerd vak` : `draagt tot ${s.capacity} rackets`}, met ${s.volume} L hoofdvolume voor schoenen, kleding en ballen.`,
    de: ({ name, specs: s }) =>
      `${name} ${s.bagType === "backpack" ? `nimmt ${s.capacity} Schläger in einem gepolsterten Fach auf` : `fasst bis zu ${s.capacity} Schläger`}, dazu ${s.volume} L Hauptvolumen für Schuhe, Kleidung und Bälle.`,
    fr: ({ name, specs: s }) =>
      `${name} ${s.bagType === "backpack" ? `accueille ${s.capacity} raquettes dans un compartiment rembourré` : `emporte jusqu’à ${s.capacity} raquettes`}, avec ${s.volume} L de volume principal pour chaussures, vêtements et balles.`,
    ru: ({ name, specs: s }) =>
      `${name} ${s.bagType === "backpack" ? `вмещает ${s.capacity} ракетки в мягком отделении` : `вмещает до ${s.capacity} ракеток`}, основной объём ${s.volume} л — для обуви, одежды и мячей.`,
  },
  strings: {
    en: ({ name, specs: s }) => `${name} is a ${s.gauge} mm ${s.material === "multifilament" ? "multifilament" : "polyester"} string, available as a 12 m set or a 200 m reel. Tension is a personal choice — our team can advise you.`,
    nl: ({ name, specs: s }) => `${name} is een ${s.material === "multifilament" ? "multifilament" : "polyester"} snaar van ${s.gauge} mm, als set van 12 m of rol van 200 m. Spanning is persoonlijk — ons team adviseert je graag.`,
    de: ({ name, specs: s }) => `${name} ist eine ${s.material === "multifilament" ? "Multifilament" : "Polyester"}-Saite in ${s.gauge} mm, als 12-m-Set oder 200-m-Rolle. Die Bespannung ist Geschmackssache — unser Team berät Sie gern.`,
    fr: ({ name, specs: s }) => `${name} est un cordage ${s.material === "multifilament" ? "multifilament" : "polyester"} de ${s.gauge} mm, en garniture de 12 m ou en bobine de 200 m. La tension est affaire de goût — notre équipe vous conseille.`,
    ru: ({ name, specs: s }) => `${name} — ${s.material === "multifilament" ? "мультифиламентная" : "полиэстерная"} струна ${s.gauge} мм: набор 12 м или бобина 200 м. Натяжение — дело вкуса, наша команда поможет подобрать.`,
  },
  grips: {
    en: ({ name }) => `${name} wraps cleanly from butt cap to throat. Replace your overgrip as soon as it loses its feel — usually every few sessions.`,
    nl: ({ name }) => `${name} wikkelt strak van dop tot hals. Vervang je overgrip zodra hij zijn gevoel verliest — meestal na enkele sessies.`,
    de: ({ name }) => `${name} lässt sich sauber von der Griffkappe bis zum Herz wickeln. Wechseln Sie das Griffband, sobald es nachlässt — meist nach wenigen Einheiten.`,
    fr: ({ name }) => `${name} s’enroule proprement du capuchon au cœur. Changez votre surgrip dès qu’il perd son toucher — en général après quelques séances.`,
    ru: ({ name }) => `${name} ровно наматывается от торца до шейки. Меняйте намотку, как только она теряет свойства — обычно через несколько тренировок.`,
  },
  accessories: {
    en: ({ name }) => `${name}: the small detail that makes long sessions more comfortable.`,
    nl: ({ name }) => `${name}: het kleine detail dat lange sessies comfortabeler maakt.`,
    de: ({ name }) => `${name}: das kleine Detail, das lange Einheiten angenehmer macht.`,
    fr: ({ name }) => `${name} : le petit détail qui rend les longues séances plus confortables.`,
    ru: ({ name }) => `${name}: деталь, с которой долгие тренировки становятся комфортнее.`,
  },
  padel: {
    en: ({ name, specs: s }) => `${name} — ${s.weight} g, ${s.core} core and a ${String(s.face).toLowerCase()} face. Always play with the wrist strap fastened.`,
    nl: ({ name, specs: s }) => `${name} — ${s.weight} g, kern van ${s.core} en een slagvlak in ${String(s.face).toLowerCase()}. Speel altijd met de polsband vast.`,
    de: ({ name, specs: s }) => `${name} — ${s.weight} g, Kern aus ${s.core} und Schlagfläche aus ${String(s.face).toLowerCase()}. Immer mit angelegter Handschlaufe spielen.`,
    fr: ({ name, specs: s }) => `${name} — ${s.weight} g, noyau ${s.core} et surface en ${String(s.face).toLowerCase()}. Jouez toujours avec la dragonne attachée.`,
    ru: ({ name, specs: s }) => `${name} — ${s.weight} г, сердечник ${s.core}, ударная поверхность: ${String(s.face).toLowerCase()}. Всегда играйте с закреплённым темляком.`,
  },
  padelGear: {
    en: ({ name }) => `${name} — selected for regular club play.`,
    nl: ({ name }) => `${name} — geselecteerd voor regelmatig clubspel.`,
    de: ({ name }) => `${name} — ausgewählt für regelmäßiges Vereinsspiel.`,
    fr: ({ name }) => `${name} — sélectionné pour le jeu régulier en club.`,
    ru: ({ name }) => `${name} — для регулярной игры в клубе.`,
  },
};

export type CopyTemplate = keyof typeof builders;

const locs: Locale[] = ["en", "nl", "de", "fr", "ru"];

export function buildTagline(a: Archetype): LocalizedText {
  return { ...taglines[a] };
}

export function buildDescription(template: CopyTemplate, p: P, a: Archetype): LocalizedText {
  const out = {} as Record<Locale, string>;
  for (const l of locs) out[l] = `${taglines[a][l]} ${builders[template][l](p)}`;
  return out as LocalizedText;
}
