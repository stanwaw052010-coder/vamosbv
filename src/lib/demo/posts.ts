/** Demo journal articles (buying guides). Generic expertise only — no company facts. */
import type { LocalizedText } from "@/lib/i18n/config";
import type { RenderSpec } from "@/lib/renders/types";

export type DemoPost = {
  slug: string;
  topic: string;
  readingMinutes: number;
  daysAgo: number;
  cover: RenderSpec;
  title: LocalizedText;
  excerpt: LocalizedText;
  body: LocalizedText;
};

export const demoPosts: DemoPost[] = [
  {
    slug: "how-to-choose-a-racket",
    topic: "guide",
    readingMinutes: 5,
    daysAgo: 6,
    cover: { kind: "racket", primary: "#1a3125", secondary: "#f1eee4", accent: "#c2d14b", mark: "Vamos", variant: "16x19" },
    title: {
      en: "How to choose your next racket",
      nl: "Hoe kies je je volgende racket?",
      de: "So finden Sie Ihren nächsten Schläger",
      fr: "Comment choisir votre prochaine raquette",
      ru: "Как выбрать следующую ракетку",
    },
    excerpt: {
      en: "Head size, weight, balance and grip — the four numbers that decide how a racket plays.",
      nl: "Kopgrootte, gewicht, balans en grip — de vier cijfers die bepalen hoe een racket speelt.",
      de: "Kopfgröße, Gewicht, Balance und Griff — vier Werte, die das Spielgefühl bestimmen.",
      fr: "Tamis, poids, équilibre et manche — les quatre chiffres qui font le caractère d’une raquette.",
      ru: "Размер головы, вес, баланс и ручка — четыре цифры, которые определяют характер ракетки.",
    },
    body: {
      en: `A racket is a set of trade-offs. Once you understand four numbers, the spec sheet starts to read like a description of how the frame will feel.

## Head size
Larger heads (102–110 in²) are more forgiving and generate easy depth. Smaller heads (95–98 in²) give a precise, connected feel but demand cleaner contact. Most club players are well served by 100 in².

## Weight
Heavier frames (305 g and up, unstrung) are more stable against fast balls; lighter frames (260–285 g) are quicker to swing and easier on long sessions.

## Balance
- **Head-light** frames feel fast at the net and through the hitting zone.
- **Even** balance is the all-round compromise.
- **Head-heavy** frames add plow-through but can feel slower.

## Grip size
Hold the racket in a continental grip: a finger’s width between fingertips and palm is a good fit. Between two sizes, take the smaller one and build it up with an overgrip.

Still unsure? Our team is happy to talk you through it.`,
      nl: `Een racket is een reeks afwegingen. Wie vier cijfers begrijpt, leest de specificaties als een beschrijving van het speelgevoel.

## Kopgrootte
Grotere koppen (102–110 in²) vergeven meer en geven makkelijk lengte. Kleinere koppen (95–98 in²) voelen precies aan maar vragen zuiver raken. Voor de meeste clubspelers is 100 in² ideaal.

## Gewicht
Zwaardere frames (vanaf 305 g onbespannen) zijn stabieler tegen snelle ballen; lichtere frames (260–285 g) zwaaien sneller en sparen je arm.

## Balans
- **Koplicht** voelt snel aan het net en door de raakzone.
- **Neutraal** is het allroundcompromis.
- **Kopzwaar** geeft extra doorslag, maar voelt trager.

## Gripmaat
Houd het racket in een continentale grip: één vingerbreedte tussen vingertoppen en handpalm is goed. Twijfel je tussen twee maten, neem de kleinste en maak hem dikker met een overgrip.

Nog twijfels? Ons team helpt je graag.`,
      de: `Ein Schläger ist eine Sammlung von Kompromissen. Wer vier Werte versteht, liest das Datenblatt wie eine Beschreibung des Spielgefühls.

## Kopfgröße
Größere Köpfe (102–110 in²) verzeihen mehr und bringen leicht Länge. Kleinere Köpfe (95–98 in²) sind präzise, verlangen aber saubere Treffer. Für die meisten Vereinsspieler passt 100 in².

## Gewicht
Schwerere Rahmen (ab 305 g unbesaitet) sind stabiler gegen schnelle Bälle; leichtere (260–285 g) lassen sich schneller schwingen.

## Balance
- **Grifflastig** wirkt schnell am Netz.
- **Ausgewogen** ist der Allround-Kompromiss.
- **Kopflastig** bringt Durchschlagskraft, wirkt aber träger.

## Griffstärke
Im Continental-Griff sollte zwischen Fingerspitzen und Handballen etwa ein Finger Platz haben. Zwischen zwei Größen lieber die kleinere wählen und mit einem Overgrip verstärken.

Unsicher? Unser Team berät Sie gern.`,
      fr: `Une raquette est une somme de compromis. Avec quatre chiffres en tête, la fiche technique devient une description du toucher.

## Taille du tamis
Les grands tamis (102–110 in²) pardonnent davantage et donnent de la profondeur. Les petits tamis (95–98 in²) offrent de la précision mais exigent un centrage propre. 100 in² convient à la plupart des joueurs de club.

## Poids
Les cadres lourds (305 g et plus, non cordés) sont stables face aux balles rapides ; les cadres légers (260–285 g) sont plus vifs.

## Équilibre
- **Léger en tête** : vif au filet.
- **Neutre** : le compromis polyvalent.
- **Lourd en tête** : plus de puissance, moins de vivacité.

## Taille de manche
En prise continentale, un doigt doit tenir entre le bout des doigts et la paume. Entre deux tailles, prenez la plus petite et ajoutez un surgrip.

Une hésitation ? Notre équipe vous conseille volontiers.`,
      ru: `Ракетка — это набор компромиссов. Разобравшись в четырёх цифрах, вы начнёте читать характеристики как описание ощущений от игры.

## Размер головы
Большая голова (102–110 in²) прощает ошибки и легко даёт глубину. Маленькая (95–98 in²) точнее, но требует чистого попадания. Большинству любителей подходит 100 in².

## Вес
Тяжёлые рамы (от 305 г без струн) стабильнее против быстрых мячей; лёгкие (260–285 г) быстрее в замахе и меньше утомляют.

## Баланс
- **Лёгкая голова** — быстрая ракетка у сетки.
- **Нейтральный** — универсальный вариант.
- **Тяжёлая голова** — больше инерции, но медленнее.

## Размер ручки
В континентальном хвате между кончиками пальцев и ладонью должен помещаться палец. Если сомневаетесь, берите меньший размер и добавьте овергрип.

Остались вопросы? Наша команда поможет с выбором.`,
    },
  },
  {
    slug: "clay-or-all-court-shoes",
    topic: "guide",
    readingMinutes: 4,
    daysAgo: 14,
    cover: { kind: "shoe", primary: "#f4f1ea", secondary: "#e8e2d4", accent: "#35664c", mark: "Vamos", variant: "clay" },
    title: {
      en: "Clay or all-court: which shoe do you need?",
      nl: "Gravel of all-court: welke schoen heb je nodig?",
      de: "Sand oder Allcourt: Welcher Schuh passt?",
      fr: "Terre battue ou toutes surfaces : quelle chaussure ?",
      ru: "Грунт или универсальное покрытие: какая обувь нужна?",
    },
    excerpt: {
      en: "The outsole decides how you move. Here is how to match it to the courts you play on.",
      nl: "De zool bepaalt hoe je beweegt. Zo stem je hem af op de banen waarop je speelt.",
      de: "Die Sohle bestimmt, wie Sie sich bewegen — so passt sie zu Ihren Plätzen.",
      fr: "La semelle décide de vos déplacements. Voici comment l’adapter à vos courts.",
      ru: "Подошва определяет, как вы двигаетесь. Как подобрать её под ваши корты.",
    },
    body: {
      en: `Many clubs in Belgium and the Netherlands play on clay or artificial clay for most of the year, while indoor winters are often on hard or carpet courts. Your shoe should follow your courts.

## Clay
A full herringbone outsole grips loose surfaces and lets you slide with control. Tight grooves also release clay instead of clogging.

## All-court
A mixed pattern with a more durable rubber compound handles hard courts and indoor surfaces, and still works on clay occasionally.

## Fit
- Try shoes on in the afternoon, with your tennis socks.
- Leave roughly a thumb’s width in front of your longest toe.
- The heel should not lift when you push off sideways.

If you play on several surfaces each week, a pair of each is the most comfortable — and lasts longer.`,
      nl: `Veel clubs in België en Nederland spelen het grootste deel van het jaar op gravel of kunstgravel, terwijl de winter vaak binnen op hardcourt of tapijt doorgaat. Je schoen volgt je banen.

## Gravel
Een volledige visgraatzool grijpt in losse ondergrond en laat je gecontroleerd glijden. Smalle groeven laten gravel ook makkelijk los.

## All-court
Een gemengd profiel met duurzamer rubber werkt op hardcourt en binnenbanen, en af en toe ook op gravel.

## Pasvorm
- Pas schoenen in de namiddag, met je tennissokken.
- Laat ongeveer een duimbreedte ruimte voor je langste teen.
- Je hiel mag niet loskomen bij zijwaartse afzet.

Speel je wekelijks op meerdere ondergronden, dan is een paar van elk het comfortabelst — en het gaat langer mee.`,
      de: `Viele Vereine in Belgien und den Niederlanden spielen den Großteil des Jahres auf Sand oder Kunstsand, im Winter oft drinnen auf Hartplatz oder Teppich. Der Schuh sollte zu Ihren Plätzen passen.

## Sand
Eine durchgehende Fischgrät-Sohle greift auf losem Belag und erlaubt kontrolliertes Rutschen.

## Allcourt
Ein gemischtes Profil mit robusterer Gummimischung funktioniert auf Hartplatz und in der Halle — und gelegentlich auf Sand.

## Passform
- Schuhe nachmittags und mit Tennissocken anprobieren.
- Etwa eine Daumenbreite Platz vor dem längsten Zeh lassen.
- Die Ferse darf beim seitlichen Abstoßen nicht rutschen.

Wer wöchentlich auf mehreren Belägen spielt, fährt mit je einem Paar am besten.`,
      fr: `En Belgique et aux Pays-Bas, beaucoup de clubs jouent la majeure partie de l’année sur terre battue ou synthétique, et l’hiver souvent en salle. Votre chaussure doit suivre vos courts.

## Terre battue
Une semelle chevrons intégrale accroche les surfaces meubles et permet de glisser en contrôle.

## Toutes surfaces
Un profil mixte et une gomme plus résistante conviennent au dur et à la salle, et ponctuellement à la terre.

## Ajustement
- Essayez vos chaussures l’après-midi, avec vos chaussettes de tennis.
- Gardez environ un pouce devant l’orteil le plus long.
- Le talon ne doit pas se soulever lors des appuis latéraux.

Si vous jouez chaque semaine sur plusieurs surfaces, une paire de chaque reste le plus confortable.`,
      ru: `Во многих клубах Бельгии и Нидерландов большую часть года играют на грунте или искусственном грунте, а зимой — в зале на харде или ковре. Обувь должна соответствовать кортам.

## Грунт
Подошва «ёлочка» держит рыхлое покрытие и позволяет контролируемо скользить.

## Универсальная
Смешанный протектор и более износостойкая резина подходят для харда и зала, а иногда и для грунта.

## Посадка
- Примеряйте обувь во второй половине дня и в теннисных носках.
- Оставьте примерно ширину большого пальца перед самым длинным пальцем ноги.
- Пятка не должна подниматься при боковом отталкивании.

Если играете на разных покрытиях каждую неделю, удобнее всего иметь пару для каждого.`,
    },
  },
  {
    slug: "polyester-or-multifilament",
    topic: "guide",
    readingMinutes: 3,
    daysAgo: 23,
    cover: { kind: "string-reel", primary: "#1a3125", secondary: "#c2d14b", accent: "#c2d14b", mark: "Vamos", variant: "1.25" },
    title: {
      en: "Polyester or multifilament? A short guide to strings",
      nl: "Polyester of multifilament? Een korte snarengids",
      de: "Polyester oder Multifilament? Ein kurzer Saitenratgeber",
      fr: "Polyester ou multifilament ? Petit guide des cordages",
      ru: "Полиэстер или мультифиламент? Коротко о струнах",
    },
    excerpt: {
      en: "Strings change a racket more than most players expect. A quick way to choose.",
      nl: "Snaren veranderen een racket meer dan je denkt. Zo kies je snel.",
      de: "Saiten verändern einen Schläger stärker als gedacht. So wählen Sie schnell.",
      fr: "Le cordage change une raquette plus qu’on ne le pense. Comment choisir.",
      ru: "Струны меняют ракетку сильнее, чем кажется. Как быстро выбрать.",
    },
    body: {
      en: `Two rackets with different strings can feel like two different frames.

## Polyester
Firm and controlled, with plenty of spin potential for long, fast swings. Polyester loses tension over time, so restring regularly.

## Multifilament
Thousands of fibres make it soft and lively — a good choice if you value comfort or have a sensitive arm.

## Gauge and tension
- Thinner gauges (1.20–1.25 mm) bite more but wear faster.
- Lower tension adds depth and comfort; higher tension adds control.

A simple rule: string at least as many times a year as you play per week.`,
      nl: `Twee rackets met andere snaren voelen als twee verschillende frames.

## Polyester
Strak en gecontroleerd, met veel spinpotentieel voor lange, snelle slagen. Polyester verliest spanning, dus laat regelmatig opnieuw bespannen.

## Multifilament
Duizenden vezels maken hem zacht en levendig — ideaal als comfort belangrijk is of je arm gevoelig is.

## Dikte en spanning
- Dunnere snaren (1,20–1,25 mm) grijpen meer maar slijten sneller.
- Lagere spanning geeft lengte en comfort; hogere spanning geeft controle.

Vuistregel: laat per jaar minstens zo vaak bespannen als je per week speelt.`,
      de: `Zwei Schläger mit unterschiedlichen Saiten fühlen sich wie zwei verschiedene Rahmen an.

## Polyester
Straff und kontrolliert, mit viel Spin-Potenzial für lange, schnelle Schläge. Polyester verliert Spannung — regelmäßig neu bespannen.

## Multifilament
Tausende Fasern machen sie weich und lebendig — ideal bei Wert auf Komfort oder empfindlichem Arm.

## Stärke und Spannung
- Dünnere Saiten (1,20–1,25 mm) greifen mehr, verschleißen aber schneller.
- Niedrigere Spannung bringt Länge und Komfort, höhere mehr Kontrolle.

Faustregel: so oft pro Jahr bespannen, wie Sie pro Woche spielen.`,
      fr: `Deux raquettes cordées différemment ressemblent à deux cadres différents.

## Polyester
Ferme et contrôlé, avec beaucoup d’effet pour les frappes amples. Le polyester perd sa tension : recordez régulièrement.

## Multifilament
Des milliers de fibres le rendent souple et vivant — idéal pour le confort ou un bras sensible.

## Jauge et tension
- Les jauges fines (1,20–1,25 mm) accrochent plus mais s’usent vite.
- Une tension basse donne de la profondeur ; une tension haute, du contrôle.

Règle simple : recordez au moins autant de fois par an que vous jouez par semaine.`,
      ru: `Две ракетки с разными струнами ощущаются как две разные рамы.

## Полиэстер
Жёсткий и контролируемый, с большим потенциалом вращения для полных быстрых замахов. Полиэстер теряет натяжение — перетягивайте регулярно.

## Мультифиламент
Тысячи волокон делают струну мягкой и «живой» — хороший выбор, если важен комфорт или рука чувствительна.

## Калибр и натяжение
- Тонкие струны (1,20–1,25 мм) лучше цепляют мяч, но быстрее изнашиваются.
- Низкое натяжение — глубина и комфорт; высокое — контроль.

Простое правило: перетягивайте ракетку в год столько раз, сколько играете в неделю.`,
    },
  },
];
