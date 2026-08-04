// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────
// Valori grezzi del design system. Nessun widget, nessuna logica: solo costanti.
// Tutto ciò che è "un numero che si ripete" vive qui e in nessun altro posto.
//
// Riferimento: docs/design-system/README.md

import 'package:flutter/widgets.dart';

// ═══ SPAZIO ═══════════════════════════════════════════════════════════════════
// Griglia da 4. Non usare valori fuori scala: se serve 18, la scala è sbagliata
// oppure il componente sta compensando un altro problema.

abstract final class Space {
  static const double x0 = 0;
  static const double x1 = 4;    // icona ↔ etichetta
  static const double x2 = 8;    // elementi dentro una riga
  static const double x3 = 12;
  static const double x4 = 16;   // padding interno delle card
  static const double x5 = 20;   // margine orizzontale dello schermo
  static const double x6 = 24;   // fra card
  static const double x7 = 32;   // fra sezioni
  static const double x8 = 40;
  static const double x9 = 48;
  static const double x10 = 64;

  /// Margine orizzontale dello schermo. 20 e non 16: a 16 le card sfiorano il
  /// bordo e sugli schermi molto arrotondati sembrano tagliate.
  static const double screenMargin = 20;

  static const EdgeInsets screen = EdgeInsets.symmetric(horizontal: screenMargin);
  static const EdgeInsets card = EdgeInsets.all(x4);
  static const EdgeInsets cardLarge = EdgeInsets.all(x5);
  static const EdgeInsets sheet = EdgeInsets.fromLTRB(x5, x6, x5, x5);
}

// ═══ RAGGI ════════════════════════════════════════════════════════════════════

abstract final class Radii {
  static const double xs = 6;    // chip, badge, tag
  static const double sm = 10;   // campi, bottoni piccoli
  static const double md = 14;   // card standard, bottoni
  static const double lg = 20;   // card in evidenza, bottom sheet
  static const double xl = 28;   // modali a tutto schermo
  static const double full = 999;

  static const BorderRadius brXs = BorderRadius.all(Radius.circular(xs));
  static const BorderRadius brSm = BorderRadius.all(Radius.circular(sm));
  static const BorderRadius brMd = BorderRadius.all(Radius.circular(md));
  static const BorderRadius brLg = BorderRadius.all(Radius.circular(lg));
  static const BorderRadius brXl = BorderRadius.all(Radius.circular(xl));
  static const BorderRadius brFull = BorderRadius.all(Radius.circular(full));

  /// Bottom sheet: arrotondato solo in alto.
  static const BorderRadius sheet =
      BorderRadius.vertical(top: Radius.circular(lg));
}

// ═══ DURATE E CURVE ═══════════════════════════════════════════════════════════

abstract final class Motion {
  /// Cambio di stato: pressione, toggle. Sotto gli 80 ms non si percepisce
  /// movimento, solo uno scatto.
  static const Duration instant = Duration(milliseconds: 80);

  /// Fade, cambio di colore, comparsa di un tooltip.
  static const Duration fast = Duration(milliseconds: 160);

  /// Transizione fra schermate, apertura di un foglio.
  static const Duration base = Duration(milliseconds: 240);

  /// Ingresso di un grafico, foglio a tutta altezza.
  static const Duration slow = Duration(milliseconds: 320);

  /// Conteggio di un numero, riempimento di un anello. Oltre i 480 ms
  /// l'utente aspetta e se ne accorge.
  static const Duration deliberate = Duration(milliseconds: 480);

  /// Sfalsamento fra elementi di una lista o barre di un grafico.
  static const Duration stagger = Duration(milliseconds: 25);

  static const Curve standard = Cubic(0.2, 0, 0, 1);
  static const Curve decelerate = Cubic(0.05, 0.7, 0.1, 1);   // ciò che entra
  static const Curve accelerate = Cubic(0.3, 0, 0.8, 0.15);   // ciò che esce

  /// Fogli e trascinamenti: devono rispondere alla velocità del dito, e una
  /// curva a durata fissa rende il rilascio innaturale.
  static const SpringDescription spring =
      SpringDescription(mass: 1, stiffness: 380, damping: 30);
}

// ═══ COLORI GREZZI ════════════════════════════════════════════════════════════
// Non usarli direttamente nei widget: passare sempre dal ColorScheme o dalle
// ThemeExtension. Sono pubblici solo perché il tema li compone.

abstract final class Palette {
  // ── neutri ──────────────────────────────────────────────────────────────────
  static const backgroundLight = Color(0xFFF7F8FA);
  static const backgroundDark = Color(0xFF0C0E11);
  static const surfaceLight = Color(0xFFFFFFFF);
  static const surfaceDark = Color(0xFF16181C);
  static const surfaceVariantLight = Color(0xFFF1F3F6);
  static const surfaceVariantDark = Color(0xFF1D2026);
  static const surfaceElevatedLight = Color(0xFFFFFFFF);
  static const surfaceElevatedDark = Color(0xFF242830);

  // ── testo (contrasti misurati in README §3.1) ───────────────────────────────
  static const textPrimaryLight = Color(0xFF0E1116);    // 18,91:1
  static const textPrimaryDark = Color(0xFFF2F4F7);     // 16,13:1
  static const textSecondaryLight = Color(0xFF5A6472);  //  6,00:1
  static const textSecondaryDark = Color(0xFFA2ADBB);   //  7,81:1

  /// Solo per etichette degli assi e metadati: sta appena sotto 4,5:1 in light.
  /// Per contenuto che l'utente deve leggere si usa il secondario.
  static const textTertiaryLight = Color(0xFF6E7885);   //  4,48:1
  static const textTertiaryDark = Color(0xFF7A8492);    //  4,69:1

  static const dividerLight = Color(0xFFE6E9EE);
  static const dividerDark = Color(0xFF262A31);
  static const borderLight = Color(0x140E1116);         // 8%
  static const borderDark = Color(0x17FFFFFF);          // 9%

  // ── funzionali ──────────────────────────────────────────────────────────────
  static const primaryLight = Color(0xFF2F6BEB);        //  4,75:1
  static const primaryDark = Color(0xFF5B8DFF);         //  5,67:1
  static const primaryPressedLight = Color(0xFF2559C4);
  static const primaryPressedDark = Color(0xFF7BA3FF);
  static const secondaryLight = Color(0xFF00A38A);
  static const secondaryDark = Color(0xFF10A183);

  // Ritoccati per superare 4,5:1 come testo in entrambe le modalità: i valori
  // di partenza (#0E8A47, #B0720A) si fermavano a 4,43 e 3,99.
  static const successLight = Color(0xFF0C7F41);        //  5,09:1
  static const successDark = Color(0xFF2FBF6E);         //  7,45:1
  static const warningLight = Color(0xFF9A6408);        //  5,00:1
  static const warningDark = Color(0xFFE5A93B);         //  8,52:1
  static const errorLight = Color(0xFFC4362B);          //  5,37:1
  static const errorDark = Color(0xFFF0625A);           //  5,59:1
}

// ═══ COLORI DEI GRAFICI ═══════════════════════════════════════════════════════
//
// Vivono in una ThemeExtension e NON nel ColorScheme: Material non ha ruoli per
// le serie, e infilarli in `tertiary` o `surfaceTint` significa che prima o poi
// un componente li userà per un bordo.
//
// L'ordine degli slot è il meccanismo di sicurezza per il daltonismo, non una
// scelta estetica: nei grafici a barre, linee e stack solo gli slot adiacenti si
// toccano. Assegnare in sequenza, mai riciclare. Verifiche in README §3.4.

@immutable
class ChartColors extends ThemeExtension<ChartColors> {
  /// Otto slot in ordine fisso: blu, arancio, teal, ambra, rosa, verde, viola, rosso.
  final List<Color> series;

  /// Rampa sequenziale a una sola tinta, chiaro → scuro. Mai un arcobaleno.
  final List<Color> sequential;

  /// Poli divergenti (caldo/freddo) e punto medio neutro. Il centro deve
  /// leggersi come "niente": mai una tinta al punto medio.
  final Color divergingNegative;
  final Color divergingPositive;
  final Color divergingMid;

  final Color grid;
  final Color axis;
  final Color surface;

  /// Slot il cui contrasto sulla superficie sta sotto 3:1. Quando compaiono
  /// devono portare etichetta diretta visibile o essere raggiungibili dalla
  /// vista tabellare (regola di sollievo, README §3.4).
  final Set<int> needsLabelRelief;

  const ChartColors({
    required this.series,
    required this.sequential,
    required this.divergingNegative,
    required this.divergingPositive,
    required this.divergingMid,
    required this.grid,
    required this.axis,
    required this.surface,
    required this.needsLabelRelief,
  });

  // ── ruoli di dominio ────────────────────────────────────────────────────────
  // Il trio dei macro è validato su TUTTE le coppie, non solo sulle adiacenti:
  // negli anelli due archi qualunque possono trovarsi affiancati.
  // La scelta istintiva blu/ambra/viola falliva (blu↔viola ΔE 4,0 sotto
  // deuteranopia, 9,5 a colori pieni). Vedi README §3.5.
  Color get protein => series[0];   // blu
  Color get carbs => series[2];     // teal
  Color get fat => series[1];       // arancio

  Color get weight => series[0];
  Color get tdee => series[6];      // viola: non confondibile col peso
  Color get calories => series[3];  // ambra — richiede sollievo in light

  /// Il colore segue l'entità, mai la posizione in classifica: se un filtro
  /// toglie una serie, le superstiti mantengono la loro tinta.
  Color forSlot(int index) {
    if (index >= series.length) {
      throw ArgumentError(
        'Slot $index oltre gli 8 disponibili. Una nona serie diventa "Altro", '
        'non un nono colore: le tinte generate sono indistinguibili sotto CVD.',
      );
    }
    return series[index];
  }

  static const ChartColors light = ChartColors(
    series: [
      Color(0xFF2F6BEB), // 1 blu
      Color(0xFFE8722C), // 2 arancio
      Color(0xFF00A38A), // 3 teal
      Color(0xFFE0A106), // 4 ambra   — 2,27:1, sollievo
      Color(0xFFE2789F), // 5 rosa    — 2,83:1, sollievo
      Color(0xFF1E8A3C), // 6 verde
      Color(0xFF6A4BD6), // 7 viola
      Color(0xFFDC4C4C), // 8 rosso
    ],
    sequential: [
      Color(0xFFDCE8FD), Color(0xFFC8DAFB), Color(0xFFADC7F9), Color(0xFF93B4F6),
      Color(0xFF7CA3F3), Color(0xFF6391F1), Color(0xFF4A7FEF), Color(0xFF2F6BEB),
      Color(0xFF2A61D6), Color(0xFF2559C4), Color(0xFF1E489F), Color(0xFF16357A),
    ],
    divergingNegative: Color(0xFF2F6BEB),
    divergingPositive: Color(0xFFE8722C),
    divergingMid: Color(0xFFEEF0F3),
    grid: Color(0xFFE6E9EE),
    axis: Color(0xFF6E7885),
    surface: Color(0xFFFFFFFF),
    needsLabelRelief: {3, 4},
  );

  /// Il dark non è un'inversione automatica del light: sono passi scelti per la
  /// banda scura e validati come insieme contro la superficie #16181C.
  static const ChartColors dark = ChartColors(
    series: [
      Color(0xFF5B8DFF), // 1 blu
      Color(0xFFD9713C), // 2 arancio
      Color(0xFF10A183), // 3 teal
      Color(0xFFBC8A0A), // 4 ambra
      Color(0xFFCE6690), // 5 rosa
      Color(0xFF2E8F49), // 6 verde — abbassato da #35A354: la coppia con il
      Color(0xFF8B71EE), //           rosa si fermava a ΔE 6,9, ora 9,4
      Color(0xFFE15A5A), // 8 rosso
    ],
    sequential: [
      Color(0xFF16357A), Color(0xFF1E489F), Color(0xFF2559C4), Color(0xFF2A61D6),
      Color(0xFF2F6BEB), Color(0xFF4A7FEF), Color(0xFF6391F1), Color(0xFF7CA3F3),
      Color(0xFF93B4F6), Color(0xFFADC7F9), Color(0xFFC8DAFB), Color(0xFFDCE8FD),
    ],
    divergingNegative: Color(0xFF5B8DFF),
    divergingPositive: Color(0xFFD9713C),
    divergingMid: Color(0xFF22262D),
    grid: Color(0xFF262A31),
    axis: Color(0xFF7A8492),
    surface: Color(0xFF16181C),
    needsLabelRelief: {},
  );

  @override
  ChartColors copyWith({
    List<Color>? series,
    List<Color>? sequential,
    Color? divergingNegative,
    Color? divergingPositive,
    Color? divergingMid,
    Color? grid,
    Color? axis,
    Color? surface,
    Set<int>? needsLabelRelief,
  }) =>
      ChartColors(
        series: series ?? this.series,
        sequential: sequential ?? this.sequential,
        divergingNegative: divergingNegative ?? this.divergingNegative,
        divergingPositive: divergingPositive ?? this.divergingPositive,
        divergingMid: divergingMid ?? this.divergingMid,
        grid: grid ?? this.grid,
        axis: axis ?? this.axis,
        surface: surface ?? this.surface,
        needsLabelRelief: needsLabelRelief ?? this.needsLabelRelief,
      );

  @override
  ChartColors lerp(ThemeExtension<ChartColors>? other, double t) {
    if (other is! ChartColors) return this;
    // Le serie NON si interpolano: a metà transizione due slot vicini
    // potrebbero collassare e la palette validata non varrebbe più.
    // Si commuta a metà strada.
    return t < 0.5 ? this : other;
  }
}

// ═══ SPECIFICHE DEI SEGNI DEI GRAFICI ═════════════════════════════════════════

@immutable
class ChartMetrics extends ThemeExtension<ChartMetrics> {
  final double lineWidth;
  final double trendLineWidth;
  final double projectionLineWidth;
  final double gridWidth;
  final double activePointRadius;
  final double rawPointRadius;

  /// Distacco fra segmenti di uno stack e barre adiacenti. Mai un bordo
  /// disegnato attorno ai segni: si usa un vuoto del colore della superficie.
  final double markGap;

  final double barWidthFactor;
  final double ringStrokeCompact;
  final double ringStrokeHero;

  /// Bersaglio minimo, anche quando il segno è più piccolo.
  final double minHitTarget;

  final double bandOpacity;
  final double areaFillOpacity;
  final double rawPointOpacity;
  final double projectionOpacity;

  const ChartMetrics({
    this.lineWidth = 2,
    this.trendLineWidth = 2.5,
    this.projectionLineWidth = 1.5,
    this.gridWidth = 1,
    this.activePointRadius = 4,
    this.rawPointRadius = 2,
    this.markGap = 2,
    this.barWidthFactor = 0.6,
    this.ringStrokeCompact = 8,
    this.ringStrokeHero = 12,
    this.minHitTarget = 24,
    this.bandOpacity = 0.12,
    this.areaFillOpacity = 0.18,
    this.rawPointOpacity = 0.22,
    this.projectionOpacity = 0.45,
  });

  @override
  ChartMetrics copyWith() => this;

  @override
  ChartMetrics lerp(ThemeExtension<ChartMetrics>? other, double t) => this;
}
