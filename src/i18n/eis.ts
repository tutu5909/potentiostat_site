// Artykuł „Co to jest EIS” (/co-to-jest-eis/ i /en/what-is-eis/): treść i źródła.
//
// Zapis w tekście (komponent Rich.astro): X_ab – indeks dolny (R_ct), [1] – odnośnik do źródła
// o tym numerze w SOURCES, **tekst** – wyróżnienie. Jednostki po wąskiej twardej spacji (N).
import { fixOrphans, type Lang } from './content';

const N = '\u202f';

export const ARTICLE_PATHS: Record<Lang, string> = { pl: '/co-to-jest-eis/', en: '/en/what-is-eis/' };
/** Daty do schema.org i pod nagłówkiem. `modified` zmień przy każdej zmianie treści. */
export const ARTICLE_DATES = { published: '2026-12-25', modified: '2026-12-25' };
export const ogImagePath = (lang: Lang) => `/og-eis-${lang}.png`;

/**
 * Źródła. Numer w tekście = pozycja na liście. `use`: na co się na nie powołujemy.
 * Sprawdzone 2026-12-25: 1, 2, 4 i 6 w treści artykułu; 3 i 7 w streszczeniu (dostęp płatny);
 * 5 tylko tytuł i dane bibliograficzne, więc stoi za nim wyłącznie pochodzenie nazwy obwodu.
 */
export const SOURCES: { authors: string; title: string; ref: string; doi: string; open: boolean; use: Record<Lang, string> }[] = [
  {
    authors: 'A. Ch. Lazanas, M. I. Prodromidis', title: 'Electrochemical Impedance Spectroscopy—A Tutorial',
    ref: 'ACS Measurement Science Au 3 (2023) 162–193', doi: '10.1021/acsmeasuresciau.2c00070', open: true,
    use: { pl: 'elementy obwodu Randlesa, szczyt półokręgu, amplituda, powtarzalność, kable, niejednoznaczność obwodów', en: 'Randles circuit elements, semicircle apex, amplitude, repeatability, cables, ambiguity of circuits' },
  },
  {
    authors: 'N. O. Laschuk, E. B. Easton, O. V. Zenkina', title: 'Reducing the resistance for the use of electrochemical impedance spectroscopy analysis in materials chemistry',
    ref: 'RSC Advances 11 (2021) 27925–27936', doi: '10.1039/D1RA03785D', open: true,
    use: { pl: 'czytanie wykresów Nyquista i Bodego, równe osie, sens fizyczny obwodu', en: 'reading Nyquist and Bode plots, equal axes, physical meaning of the circuit' },
  },
  {
    authors: 'S. Wang, J. Zhang, O. Gharbi, V. Vivier, M. Gao, M. E. Orazem', title: 'Electrochemical impedance spectroscopy',
    ref: 'Nature Reviews Methods Primers 1 (2021) 41', doi: '10.1038/s43586-021-00039-w', open: false,
    use: { pl: 'zastosowania, znaczenie relacji Kramersa–Kroniga', en: 'applications, importance of the Kramers–Kronig relations' },
  },
  {
    authors: 'S. M. Gateman, O. Gharbi, H. Gomes de Melo, K. Ngo, M. Turmine, V. Vivier', title: 'On the use of a constant phase element (CPE) in electrochemistry',
    ref: 'Current Opinion in Electrochemistry 36 (2022) 101133', doi: '10.1016/j.coelec.2022.101133', open: false,
    use: { pl: 'skąd się bierze CPE i dlaczego Q nie jest pojemnością', en: 'where a CPE comes from and why Q is not a capacitance' },
  },
  {
    authors: 'J. E. B. Randles', title: 'Kinetics of rapid electrode reactions',
    ref: 'Discussions of the Faraday Society 1 (1947) 11–19', doi: '10.1039/DF9470100011', open: false,
    use: { pl: 'praca, od której obwód ma nazwę', en: 'the paper the circuit is named after' },
  },
  {
    authors: 'C. Erinmwingbovo, F. La Mantia', title: 'Estimation and correction of instrument artefacts in dynamic impedance spectra',
    ref: 'Scientific Reports 11 (2021) 1362', doi: '10.1038/s41598-020-80468-x', open: true,
    use: { pl: 'błędy przy wysokich częstotliwościach: przyrząd, pojemności rozproszone, elektroda odniesienia', en: 'high-frequency errors: instrument, stray capacitance, reference electrode' },
  },
  {
    authors: 'M. Schönleber, D. Klotz, E. Ivers-Tiffée', title: 'A Method for Improving the Robustness of linear Kramers-Kronig Validity Tests',
    ref: 'Electrochimica Acta 131 (2014) 20–27', doi: '10.1016/j.electacta.2014.01.034', open: false,
    use: { pl: 'test Lin-KK', en: 'the Lin-KK test' },
  },
];

interface Term { term: string; text: string }
interface Section { nav: string; kicker: string; h2: string }

export interface Article {
  title: string;
  description: string;
  ogAlt: string;
  footLink: string;
  h1: string;
  lead: string;
  dateLabel: string;
  what: Section & { paras: string[] };
  nyquist: Section & { lead: string; read: Term[]; tryTitle: string; tries: string[] };
  lab: {
    caption: string; noJs: string; axisX: string; axisY: string; nyqAlt: string; bodeAlt: string;
    bodeMag: string; bodePhase: string; bodeF: string;
    group: string; rs: string; rct: string; cdl: string; q: string; alpha: string; sigma: string; point: string;
    presetsLabel: string; presets: [string, string, string];
    ro: { f: string; re: string; im: string; mag: string; phase: string; peak: string };
  };
  bode: Section & { lead: string; read: Term[]; trap: string };
  randles: Section & { lead: string; circuitAlt: string; solution: string; electrode: string; items: (Term & { sym: string })[]; formulaTitle: string; formulas: string[]; name: string };
  errors: Section & { items: Term[] };
  example: Section & { lead: string; caption: string; figAlt: string; steps: Term[]; end: string };
  sources: Section & { open: string; paid: string };
  demo: { h2: string; text: string; button: string; home: string; homeLink: string };
}

const RAW: Record<Lang, Article> = {
  pl: {
    title: 'Co to jest EIS? Jak czytać wykres Nyquista i Bodego',
    description: 'Co mierzy spektroskopia impedancyjna (EIS), jak czytać wykres Nyquista i Bodego i co znaczą elementy obwodu Randlesa. Z wykresem do ruszania suwakami.',
    ogAlt: 'Wykres Nyquista: półokrąg od R_s do R_s + R_ct'.replace(/_/g, ''),
    footLink: 'Co to jest EIS',
    h1: 'Co to jest EIS i jak czytać wykres Nyquista',
    lead: 'EIS (elektrochemiczna spektroskopia impedancyjna) sprawdza, jak elektroda w roztworze przewodzi prąd zmienny o różnych częstotliwościach. Z jednego pomiaru odczytasz osobno opór roztworu, opór reakcji na elektrodzie i pojemność jej powierzchni.',
    dateLabel: 'Opublikowano',
    what: {
      nav: 'Co mierzy',
      kicker: 'Podstawy',
      h2: 'Mała sinusoida napięcia i odpowiedź prądu',
      paras: [
        `Potencjostat ustawia na elektrodzie stałe napięcie i dodaje do niego małą sinusoidę, zwykle kilka miliwoltów. Prąd też faluje, ale z inną amplitudą i z przesunięciem w czasie. Stosunek napięcia do prądu to **impedancja Z**. Opisują ją dwie liczby: wielkość |Z| w omach i faza φ w stopniach. Pomiar powtarza się dla kolejnych częstotliwości, np. od 100${N}kHz do 0,1${N}Hz.`,
        `Zwykły rezystor nie przesuwa prądu: φ = 0°, a |Z| jest takie samo przy każdej częstotliwości. Kondensator przesuwa prąd o ćwierć okresu: φ = −90°, a |Z| = 1/(2πfC), więc im szybsze zmiany, tym łatwiej przewodzi. Elektroda w roztworze zachowuje się trochę jak jedno, trochę jak drugie, a proporcje zależą od częstotliwości. Dlatego zjawiska, które przy prądzie stałym są zlane w jedną liczbę, tu się rozdzielają.`,
        'Zamiast |Z| i φ podaje się też część rzeczywistą Z′ = |Z|·cos φ i urojoną Z″ = |Z|·sin φ. Z′ zachowuje się jak opór, Z″ opisuje magazynowanie ładunku. To te same dane, tylko inaczej zapisane.',
        'EIS stosuje się m.in. w badaniach baterii, korozji metali i biosensorów [3].',
      ],
    },
    nyquist: {
      nav: 'Nyquist',
      kicker: 'Wykres Nyquista',
      h2: 'Półokrąg to reakcja, ogon to dyfuzja',
      lead: 'Oś pozioma to Z′, pionowa to −Z″ (z minusem, bo dla kondensatora Z″ jest ujemne). Każdy punkt to jedna częstotliwość: wysokie są po lewej, niskie po prawej [2].',
      read: [
        { term: 'Lewy koniec półokręgu', text: 'Opór roztworu R_s. Przy wysokiej częstotliwości pojemność elektrody jest dla prądu zwarciem i zostaje sam roztwór [2].' },
        { term: 'Średnica półokręgu', text: 'Opór przeniesienia ładunku R_ct. Szybka reakcja daje mały półokrąg, wolna duży [1][2].' },
        { term: 'Szczyt półokręgu', text: 'Tu 2πf = 1/(R_ct·C_dl) [1]. Znasz częstotliwość szczytu i średnicę, więc policzysz pojemność C_dl.' },
        { term: 'Prosty ogon pod kątem 45°', text: 'Dyfuzja: reakcja czeka, aż substancja dopłynie z roztworu [1][2].' },
        { term: 'Spłaszczony półokrąg', text: 'Elektroda nie jest idealnym kondensatorem. Opisuje to element CPE [4].' },
      ],
      tryTitle: 'Spróbuj na wykresie',
      tries: [
        'Zwiększ R_s. Cały wykres jedzie w prawo, a kształt zostaje.',
        'Zwiększ R_ct. Półokrąg rośnie, a jego szczyt przechodzi na niższą częstotliwość.',
        'Zmień samo C_dl. Półokrąg stoi w miejscu, przesuwają się tylko punkty na nim. Bez podpisanych częstotliwości pojemności z wykresu Nyquista nie odczytasz.',
        'Zmniejsz α poniżej 1. Półokrąg się spłaszcza.',
        'Zwiększ σ. Po prawej wyrasta ogon dyfuzji.',
      ],
    },
    lab: {
      caption: 'Wykres liczony w przeglądarce ze wzorów na obwód Randlesa. To obliczenia, nie pomiar.',
      noJs: `Suwaki wymagają JavaScriptu. Bez niego widzisz wykres dla R_s = 100${N}Ω, R_ct = 10${N}kΩ i C_dl = 100${N}nF.`,
      axisX: 'Z′ / kΩ', axisY: '−Z″ / kΩ',
      nyqAlt: 'Wykres Nyquista. Półokrąg od {a} do {b}, szczyt półokręgu przy {f}.',
      bodeAlt: `Wykres Bodego. |Z| od {hi} przy 100${N}kHz do {lo} przy 0,1${N}Hz.`,
      bodeMag: '|Z| / Ω', bodePhase: '−φ / °', bodeF: 'f / Hz',
      group: 'Elementy obwodu',
      rs: 'R_s, roztwór', rct: 'R_ct, reakcja', cdl: 'C_dl, pojemność', q: 'Q, CPE', alpha: 'α, wykładnik CPE', sigma: 'σ, dyfuzja (Warburg)',
      point: 'Zaznaczony punkt',
      presetsLabel: 'Gotowe ustawienia',
      presets: ['Sztuczna celka', 'Spłaszczony', 'Z dyfuzją'],
      ro: { f: 'f', re: 'Z′', im: '−Z″', mag: '|Z|', phase: '−φ', peak: 'szczyt półokręgu' },
    },
    bode: {
      nav: 'Bode',
      kicker: 'Wykres Bodego',
      h2: 'Te same dane, ale widać częstotliwość',
      lead: 'Wykres Bodego to dwie krzywe nad wspólną osią częstotliwości: |Z| i faza. Od razu widać, przy jakiej częstotliwości co się dzieje [1]. Zmieniaj suwaki wyżej i porównuj oba wykresy.',
      read: [
        { term: 'Płaski odcinek |Z|, faza blisko 0°', text: 'Rządzi opór. Płasko po prawej (wysokie f): R_s. Płasko po lewej (niskie f): R_s + R_ct, jeśli nie ma dyfuzji.' },
        { term: '|Z| spada 10 razy na 10 razy wyższą f', text: 'Nachylenie −1, faza zbliża się do −90°. Rządzi pojemność [2].' },
        { term: 'Nachylenie −½, faza ok. −45°', text: 'Przy niskich częstotliwościach to znak dyfuzji.' },
      ],
      trap: `**Uwaga:** ekstremum fazy to nie szczyt półokręgu. W naszej sztucznej celce szczyt jest przy 159${N}Hz, a faza sięga najdalej (−78,6°) przy 1,6${N}kHz. Do liczenia C_dl bierz szczyt z wykresu Nyquista.`,
    },
    randles: {
      nav: 'Obwód Randlesa',
      kicker: 'Obwód Randlesa',
      h2: 'Co oznacza każdy element',
      lead: 'Wynik EIS porównuje się z prostym obwodem elektrycznym, w którym każda część odpowiada jednemu zjawisku. Najczęstszy dla pojedynczej reakcji jest obwód Randlesa.',
      circuitAlt: 'Obwód Randlesa: R_s szeregowo, dalej dwie równoległe gałęzie: C_dl u góry, a na dole R_ct i element Warburga W'.replace(/_/g, ''),
      solution: 'roztwór', electrode: 'elektroda',
      items: [
        { sym: 'R_s', term: 'Opór roztworu', text: 'Opór elektrolitu między elektrodą odniesienia a pracującą [1]. Maleje, gdy dodasz soli albo przysuniesz elektrodę odniesienia.' },
        { sym: 'C_dl', term: 'Pojemność warstwy podwójnej', text: 'Ładunek w elektrodzie i jony ustawione naprzeciw niego w roztworze tworzą kondensator. Im większa powierzchnia elektrody, tym większa pojemność.' },
        { sym: 'R_ct', term: 'Opór przeniesienia ładunku', text: 'Mówi, jak trudno elektronom przejść między elektrodą a substancją w roztworze, czyli jak szybka jest reakcja [1]. Zależy od potencjału, więc zapisz, przy jakim mierzysz.' },
        { sym: 'W', term: 'Element Warburga', text: 'Dyfuzja, czyli dopływ substancji do elektrody [1]. Liczy się przy niskich częstotliwościach, gdy reakcja zdąży zużyć to, co jest blisko. Większa σ to trudniejszy dopływ.' },
        { sym: 'CPE', term: 'Element stałofazowy', text: 'Wstawia się go zamiast C_dl, gdy półokrąg jest spłaszczony. Bierze się z tego, że różne miejsca elektrody mają różne stałe czasowe [4]. Dla α = 1 to zwykły kondensator. Dla α < 1 wartość Q nie jest pojemnością i nie wolno podawać jej w faradach [4].' },
      ],
      formulaTitle: 'Wzory użyte w wykresie',
      formulas: [
        'Z = R_s + 1 / (Y + 1 / (R_ct + Z_W))',
        'Y = Q·(j·2πf)^α, a dla α = 1: Y = j·2πf·C_dl',
        'Z_W = σ·(1 − j) / √(2πf)',
      ],
      name: 'Nazwa pochodzi od Johna E. B. Randlesa i jego pracy z 1947 roku [5].',
    },
    errors: {
      nav: 'Błędy',
      kicker: 'Typowe błędy',
      h2: 'Sześć rzeczy, które psują pomiar',
      items: [
        { term: 'Za duża amplituda', text: `Wzory zakładają, że prąd jest proporcjonalny do napięcia, a w elektrodzie to prawda tylko dla małych zmian. Trzymaj się poniżej 10${N}mV wartości skutecznej [1]. Sprawdzian: zmniejsz amplitudę o połowę. Wykres ma wyjść taki sam.` },
        { term: 'Próbka zmienia się w trakcie', text: `Jeden okres przy 0,1${N}Hz trwa 10${N}s, a przy 0,01${N}Hz już 100${N}s, więc niskie częstotliwości zajmują większość pomiaru. Poczekaj, aż potencjał się ustali, a potem zmierz dwa razy pod rząd. Wyniki mają być identyczne [1].` },
        { term: 'Kable i elektroda odniesienia', text: `Przy wysokich częstotliwościach wynik psują pojemność i indukcyjność kabli [1], sam przyrząd i elektroda odniesienia o dużym oporze [6]. Używaj krótkich, ekranowanych kabli. Zmierz najpierw sztuczną celkę: jeśli już na niej prawy koniec Bodego odbiega od rezystora, winna jest aparatura.` },
        { term: 'Różne skale osi', text: `Na wykresie Nyquista 1${N}kΩ musi mieć tę samą długość w pionie i w poziomie [2]. Inaczej półokrąg wygląda jak elipsa, a ogon 45° ma inny kąt.` },
        { term: 'Obwód, który pasuje, ale nic nie znaczy', text: 'Do jednego wyniku pasuje więcej niż jeden obwód [1], a każdy dodany element poprawia dopasowanie. Dobra zgodność nie wystarczy: każdy element musi odpowiadać czemuś, co naprawdę jest w próbce [2].' },
        { term: 'Brak kontroli danych', text: 'W poprawnym pomiarze Z′ i Z″ są ze sobą powiązane relacjami Kramersa–Kroniga [1][3]. Test Lin-KK [7] sprawdza to automatycznie. Zrób go przed dopasowaniem obwodu, bo z niespójnych danych też wyjdą liczby, tylko bez sensu.' },
      ],
    },
    example: {
      nav: 'Przykład',
      kicker: 'Przykład',
      h2: 'Odczyt krok po kroku: sztuczna celka',
      lead: `Sztuczna celka to płytka z rezystorami i kondensatorem zamiast elektrod w roztworze. Nasza ma R_s = 100${N}Ω, R_ct = 10${N}kΩ i C_dl = 100${N}nF. Wynik znasz z góry, więc sprawdzisz na niej i przyrząd, i swoje czytanie wykresu.`,
      caption: 'Symulacja, nie pomiar: punkty policzone ze wzoru, bez szumu i bez wpływu kabli.',
      figAlt: `Symulacja sztucznej celki, wykres Nyquista: półokrąg od 100${N}Ω do 10,1${N}kΩ, szczyt −Z″ ok. 5${N}kΩ przy 159${N}Hz`,
      steps: [
        { term: `Lewy koniec: 100${N}Ω`, text: `Czyli R_s = 100${N}Ω. Na wykresie Nyquista ledwo to widać, bo cały półokrąg jest 100 razy większy. Na wykresie Bodego to płaski odcinek po prawej.` },
        { term: `Prawy koniec: 10,1${N}kΩ`, text: `To R_s + R_ct, więc R_ct = 10,1 − 0,1 = 10${N}kΩ.` },
        { term: `Szczyt: 159${N}Hz`, text: `C_dl = 1 / (2π · 159${N}Hz · 10${N}000${N}Ω) = 100${N}nF.` },
        { term: 'Brak ogona', text: 'W rezystorach i kondensatorze nic nie dyfunduje. Ogon na sztucznej celce oznaczałby błąd pomiaru.' },
      ],
      end: 'Wszystkie trzy wartości zgadzają się z elementami na płytce.',
    },
    sources: { nav: 'Źródła', kicker: 'Źródła', h2: 'Skąd to wiemy', open: 'pełny tekst za darmo', paid: 'pełny tekst płatny' },
    demo: {
      h2: 'Zmierz tę celkę w przeglądarce',
      text: 'W trybie demo naszej aplikacji zmierzysz tę samą sztuczną celkę (symulowaną) i dopasujesz do wyniku obwód. Nic nie instalujesz i nie potrzebujesz sprzętu.',
      button: 'Otwórz demo',
      home: 'Artykuł jest częścią strony projektu',
      homeLink: 'Potencjostat AD5941',
    },
  },
  en: {
    title: 'What is EIS? How to read Nyquist and Bode plots',
    description: 'What electrochemical impedance spectroscopy (EIS) measures, how to read Nyquist and Bode plots, and what each Randles circuit element means. With sliders.',
    ogAlt: 'Nyquist plot: a semicircle from Rs to Rs + Rct',
    footLink: 'What is EIS',
    h1: 'What is EIS and how to read a Nyquist plot',
    lead: 'EIS (electrochemical impedance spectroscopy) tests how an electrode in solution conducts alternating current at different frequencies. From one measurement you read separately the resistance of the solution, the resistance of the electrode reaction and the capacitance of the electrode surface.',
    dateLabel: 'Published',
    what: {
      nav: 'What it measures',
      kicker: 'Basics',
      h2: 'A small voltage sine and the current it causes',
      paras: [
        `The potentiostat holds the electrode at a constant voltage and adds a small sine wave to it, usually a few millivolts. The current oscillates too, but with a different amplitude and shifted in time. The ratio of voltage to current is the **impedance Z**. Two numbers describe it: the magnitude |Z| in ohms and the phase φ in degrees. The measurement is repeated at many frequencies, e.g. from 100${N}kHz down to 0.1${N}Hz.`,
        `A plain resistor does not shift the current: φ = 0° and |Z| is the same at every frequency. A capacitor shifts the current by a quarter of a period: φ = −90° and |Z| = 1/(2πfC), so the faster the change, the more easily it conducts. An electrode in solution behaves partly like one and partly like the other, and the mix depends on frequency. That is why processes that merge into a single number at direct current come apart here.`,
        'Instead of |Z| and φ you will also see the real part Z′ = |Z|·cos φ and the imaginary part Z″ = |Z|·sin φ. Z′ behaves like a resistance, Z″ describes charge storage. It is the same data written differently.',
        'EIS is used, among others, to study batteries, metal corrosion and biosensors [3].',
      ],
    },
    nyquist: {
      nav: 'Nyquist',
      kicker: 'Nyquist plot',
      h2: 'The semicircle is the reaction, the tail is diffusion',
      lead: 'The horizontal axis is Z′, the vertical one is −Z″ (with a minus, because Z″ of a capacitor is negative). Each point is one frequency: high ones are on the left, low ones on the right [2].',
      read: [
        { term: 'Left end of the semicircle', text: 'The solution resistance R_s. At high frequency the electrode capacitance is a short circuit for the current, so only the solution is left [2].' },
        { term: 'Diameter of the semicircle', text: 'The charge-transfer resistance R_ct. A fast reaction gives a small semicircle, a slow one a large semicircle [1][2].' },
        { term: 'Top of the semicircle', text: 'Here 2πf = 1/(R_ct·C_dl) [1]. With the frequency of the top and the diameter you can calculate the capacitance C_dl.' },
        { term: 'Straight tail at 45°', text: 'Diffusion: the reaction waits for the substance to arrive from the solution [1][2].' },
        { term: 'Flattened semicircle', text: 'The electrode is not an ideal capacitor. The CPE element describes this [4].' },
      ],
      tryTitle: 'Try it on the plot',
      tries: [
        'Increase R_s. The whole plot moves right and keeps its shape.',
        'Increase R_ct. The semicircle grows and its top moves to a lower frequency.',
        'Change only C_dl. The semicircle stays put, only the points slide along it. Without labelled frequencies you cannot read the capacitance from a Nyquist plot.',
        'Lower α below 1. The semicircle flattens.',
        'Increase σ. A diffusion tail grows on the right.',
      ],
    },
    lab: {
      caption: 'The plot is calculated in your browser from the Randles circuit formulas. It is a calculation, not a measurement.',
      noJs: `The sliders need JavaScript. Without it you see the plot for R_s = 100${N}Ω, R_ct = 10${N}kΩ and C_dl = 100${N}nF.`,
      axisX: 'Z′ / kΩ', axisY: '−Z″ / kΩ',
      nyqAlt: 'Nyquist plot. Semicircle from {a} to {b}, top of the semicircle at {f}.',
      bodeAlt: `Bode plot. |Z| from {hi} at 100${N}kHz to {lo} at 0.1${N}Hz.`,
      bodeMag: '|Z| / Ω', bodePhase: '−φ / °', bodeF: 'f / Hz',
      group: 'Circuit elements',
      rs: 'R_s, solution', rct: 'R_ct, reaction', cdl: 'C_dl, capacitance', q: 'Q, CPE', alpha: 'α, CPE exponent', sigma: 'σ, diffusion (Warburg)',
      point: 'Marked point',
      presetsLabel: 'Ready settings',
      presets: ['Dummy cell', 'Flattened', 'With diffusion'],
      ro: { f: 'f', re: 'Z′', im: '−Z″', mag: '|Z|', phase: '−φ', peak: 'semicircle top' },
    },
    bode: {
      nav: 'Bode',
      kicker: 'Bode plot',
      h2: 'The same data, with the frequency visible',
      lead: 'A Bode plot is two curves over one frequency axis: |Z| and phase. You see at once what happens at which frequency [1]. Move the sliders above and compare the two plots.',
      read: [
        { term: 'Flat |Z|, phase near 0°', text: 'A resistance dominates. Flat on the right (high f): R_s. Flat on the left (low f): R_s + R_ct, if there is no diffusion.' },
        { term: '|Z| falls 10 times when f rises 10 times', text: 'Slope −1, phase heading for −90°. The capacitance dominates [2].' },
        { term: 'Slope −½, phase about −45°', text: 'At low frequencies this is a sign of diffusion.' },
      ],
      trap: `**Careful:** the phase extreme is not the top of the semicircle. In our dummy cell the top is at 159${N}Hz, while the phase goes furthest (−78.6°) at 1.6${N}kHz. To calculate C_dl, use the top from the Nyquist plot.`,
    },
    randles: {
      nav: 'Randles circuit',
      kicker: 'Randles circuit',
      h2: 'What each element means',
      lead: 'An EIS result is compared with a simple electrical circuit in which every part stands for one process. For a single reaction the most common one is the Randles circuit.',
      circuitAlt: 'Randles circuit: Rs in series, then two parallel branches: Cdl on top, Rct and the Warburg element W at the bottom',
      solution: 'solution', electrode: 'electrode',
      items: [
        { sym: 'R_s', term: 'Solution resistance', text: 'The resistance of the electrolyte between the reference and the working electrode [1]. It drops when you add salt or move the reference electrode closer.' },
        { sym: 'C_dl', term: 'Double-layer capacitance', text: 'The charge in the electrode and the ions lined up against it in the solution form a capacitor. The larger the electrode surface, the larger the capacitance.' },
        { sym: 'R_ct', term: 'Charge-transfer resistance', text: 'It says how hard it is for electrons to pass between the electrode and the substance in solution, that is, how fast the reaction is [1]. It depends on the potential, so note the potential you measure at.' },
        { sym: 'W', term: 'Warburg element', text: 'Diffusion, the supply of the substance to the electrode [1]. It matters at low frequencies, when the reaction has time to use up what is nearby. A larger σ means a harder supply.' },
        { sym: 'CPE', term: 'Constant phase element', text: 'It replaces C_dl when the semicircle is flattened. It comes from different places on the electrode having different time constants [4]. For α = 1 it is a plain capacitor. For α < 1 the value Q is not a capacitance and must not be given in farads [4].' },
      ],
      formulaTitle: 'Formulas used in the plot',
      formulas: [
        'Z = R_s + 1 / (Y + 1 / (R_ct + Z_W))',
        'Y = Q·(j·2πf)^α, and for α = 1: Y = j·2πf·C_dl',
        'Z_W = σ·(1 − j) / √(2πf)',
      ],
      name: 'The name comes from John E. B. Randles and his 1947 paper [5].',
    },
    errors: {
      nav: 'Mistakes',
      kicker: 'Common mistakes',
      h2: 'Six things that spoil a measurement',
      items: [
        { term: 'Too large an amplitude', text: `The formulas assume that current is proportional to voltage, and for an electrode this holds only for small changes. Stay below 10${N}mV rms [1]. To check, halve the amplitude. The plot should come out the same.` },
        { term: 'The sample changes during the run', text: `One period takes 10${N}s at 0.1${N}Hz and 100${N}s at 0.01${N}Hz, so low frequencies take most of the measurement time. Wait until the potential settles, then measure twice in a row. The results should be identical [1].` },
        { term: 'Cables and the reference electrode', text: `At high frequencies the result is spoiled by cable capacitance and inductance [1], by the instrument itself and by a high-resistance reference electrode [6]. Use short, shielded cables. Measure a dummy cell first: if the right end of its Bode plot already departs from the resistor, the setup is to blame.` },
        { term: 'Different axis scales', text: `On a Nyquist plot 1${N}kΩ must have the same length vertically and horizontally [2]. Otherwise the semicircle looks like an ellipse and the 45° tail gets another angle.` },
        { term: 'A circuit that fits but means nothing', text: 'More than one circuit fits the same result [1], and every added element improves the fit. Good agreement is not enough: each element must stand for something that really is in the sample [2].' },
        { term: 'No data check', text: 'In a valid measurement Z′ and Z″ are linked by the Kramers–Kronig relations [1][3]. The Lin-KK test [7] checks this automatically. Run it before fitting a circuit, because inconsistent data give numbers too, only meaningless ones.' },
      ],
    },
    example: {
      nav: 'Example',
      kicker: 'Example',
      h2: 'Reading a plot step by step: the dummy cell',
      lead: `A dummy cell is a board with resistors and a capacitor instead of electrodes in solution. Ours has R_s = 100${N}Ω, R_ct = 10${N}kΩ and C_dl = 100${N}nF. You know the result beforehand, so it checks both the instrument and your reading of the plot.`,
      caption: 'A simulation, not a measurement: points calculated from the formula, with no noise and no cable effects.',
      figAlt: `Simulated dummy cell, Nyquist plot: semicircle from 100${N}Ω to 10.1${N}kΩ, top of −Z″ about 5${N}kΩ at 159${N}Hz`,
      steps: [
        { term: `Left end: 100${N}Ω`, text: `So R_s = 100${N}Ω. It is barely visible on the Nyquist plot, because the semicircle is 100 times larger. On the Bode plot it is the flat part on the right.` },
        { term: `Right end: 10.1${N}kΩ`, text: `This is R_s + R_ct, so R_ct = 10.1 − 0.1 = 10${N}kΩ.` },
        { term: `Top: 159${N}Hz`, text: `C_dl = 1 / (2π · 159${N}Hz · 10${N}000${N}Ω) = 100${N}nF.` },
        { term: 'No tail', text: 'Nothing diffuses in resistors and a capacitor. A tail on a dummy cell would mean a measurement error.' },
      ],
      end: 'All three values match the parts on the board.',
    },
    sources: { nav: 'Sources', kicker: 'Sources', h2: 'How we know this', open: 'free full text', paid: 'paid full text' },
    demo: {
      h2: 'Measure this cell in your browser',
      text: 'In the demo mode of our app you measure the same dummy cell (simulated) and fit a circuit to the result. Nothing to install, no hardware needed.',
      button: 'Open the demo',
      home: 'This article is part of the project site',
      homeLink: 'AD5941 Potentiostat',
    },
  },
};

export const ARTICLE: Record<Lang, Article> = {
  pl: fixOrphans(RAW.pl, (p) => ['title', 'description', 'ogAlt', 'h1'].includes(p)),
  en: RAW.en,
};
