// ─── TEMA MATERIAL 3 ──────────────────────────────────────────────────────────
// ColorScheme, TextTheme, ThemeData e temi dei componenti.
//
// Scelta di fondo: colori ESPLICITI, non generati. `ColorScheme.fromSeed`
// produce armonie gradevoli ma imprevedibili, e i colori dei grafici sono
// passati per un validatore — non possono essere il risultato di un algoritmo di
// armonizzazione che nessuno ha misurato. Ogni ruolo è scritto a mano.
//
// Riferimento: docs/design-system/README.md

import 'package:flutter/material.dart';
import 'tokens.dart';

// ═══ TIPOGRAFIA ═══════════════════════════════════════════════════════════════

abstract final class AppTypography {
  static const String fontFamily = 'Inter';
  static const List<String> fallback = [
    '-apple-system', 'SF Pro Text', 'Segoe UI', 'Roboto', 'sans-serif',
  ];

  /// `cv05`: l minuscola con la coda — distingue l da I e da 1, che in un'app
  /// piena di numeri e unità di misura non è un dettaglio.
  static const List<FontFeature> features = [
    FontFeature('cv05', 1),
    FontFeature('ss03', 1),
  ];

  /// Cifre a larghezza fissa. Solo dove i numeri si incolonnano: su un numero
  /// grande isolato fanno sembrare `121` slegato.
  static const FontFeature tabular = FontFeature.tabularFigures();

  static TextStyle _base(
    double size,
    double height,
    FontWeight weight,
    double tracking, {
    bool tabularNums = false,
  }) =>
      TextStyle(
        fontFamily: fontFamily,
        fontFamilyFallback: fallback,
        fontSize: size,
        height: height / size,
        fontWeight: weight,
        letterSpacing: tracking * size,
        fontFeatures: tabularNums ? [...features, tabular] : features,
      );

  // ── scala testuale ──────────────────────────────────────────────────────────
  static final display = _base(40, 44, FontWeight.w700, -0.022);
  static final title1 = _base(30, 36, FontWeight.w700, -0.018);
  static final title2 = _base(24, 30, FontWeight.w600, -0.012);
  static final title3 = _base(20, 26, FontWeight.w600, -0.008);
  static final bodyLg = _base(17, 24, FontWeight.w400, 0);
  static final body = _base(15, 22, FontWeight.w400, 0);
  static final callout = _base(15, 20, FontWeight.w500, 0);
  static final label = _base(13, 18, FontWeight.w500, 0.004);
  static final caption = _base(12, 16, FontWeight.w500, 0.010);
  static final overline = _base(11, 14, FontWeight.w600, 0.060);

  // ── scala numerica ──────────────────────────────────────────────────────────
  // Proporzionali sui numeri protagonisti, tabulari solo nelle colonne.
  static final metricXl = _base(44, 46, FontWeight.w700, -0.024);
  static final metricLg = _base(32, 34, FontWeight.w600, -0.020);
  static final metricMd = _base(22, 26, FontWeight.w600, -0.012);
  static final metricSm = _base(15, 20, FontWeight.w600, 0, tabularNums: true);

  static TextTheme textTheme(Color primary, Color secondary) => TextTheme(
        displayLarge: display.copyWith(color: primary),
        displayMedium: title1.copyWith(color: primary),
        displaySmall: title2.copyWith(color: primary),
        headlineLarge: title1.copyWith(color: primary),
        headlineMedium: title2.copyWith(color: primary),
        headlineSmall: title3.copyWith(color: primary),
        titleLarge: title3.copyWith(color: primary),
        titleMedium: callout.copyWith(color: primary),
        titleSmall: label.copyWith(color: primary),
        bodyLarge: bodyLg.copyWith(color: primary),
        bodyMedium: body.copyWith(color: primary),
        bodySmall: caption.copyWith(color: secondary),
        labelLarge: callout.copyWith(color: primary),
        labelMedium: label.copyWith(color: secondary),
        labelSmall: overline.copyWith(color: secondary),
      );
}

// ═══ ESTENSIONE: RUOLI CHE MATERIAL NON HA ════════════════════════════════════

@immutable
class AppColors extends ThemeExtension<AppColors> {
  final Color textPrimary;
  final Color textSecondary;
  final Color textTertiary;
  final Color surfaceElevated;
  final Color border;
  final Color success;
  final Color warning;
  final Color info;

  const AppColors({
    required this.textPrimary,
    required this.textSecondary,
    required this.textTertiary,
    required this.surfaceElevated,
    required this.border,
    required this.success,
    required this.warning,
    required this.info,
  });

  static const light = AppColors(
    textPrimary: Palette.textPrimaryLight,
    textSecondary: Palette.textSecondaryLight,
    textTertiary: Palette.textTertiaryLight,
    surfaceElevated: Palette.surfaceElevatedLight,
    border: Palette.borderLight,
    success: Palette.successLight,
    warning: Palette.warningLight,
    info: Palette.primaryLight,
  );

  static const dark = AppColors(
    textPrimary: Palette.textPrimaryDark,
    textSecondary: Palette.textSecondaryDark,
    textTertiary: Palette.textTertiaryDark,
    surfaceElevated: Palette.surfaceElevatedDark,
    border: Palette.borderDark,
    success: Palette.successDark,
    warning: Palette.warningDark,
    info: Palette.primaryDark,
  );

  @override
  AppColors copyWith({
    Color? textPrimary, Color? textSecondary, Color? textTertiary,
    Color? surfaceElevated, Color? border, Color? success,
    Color? warning, Color? info,
  }) =>
      AppColors(
        textPrimary: textPrimary ?? this.textPrimary,
        textSecondary: textSecondary ?? this.textSecondary,
        textTertiary: textTertiary ?? this.textTertiary,
        surfaceElevated: surfaceElevated ?? this.surfaceElevated,
        border: border ?? this.border,
        success: success ?? this.success,
        warning: warning ?? this.warning,
        info: info ?? this.info,
      );

  @override
  AppColors lerp(ThemeExtension<AppColors>? other, double t) {
    if (other is! AppColors) return this;
    return AppColors(
      textPrimary: Color.lerp(textPrimary, other.textPrimary, t)!,
      textSecondary: Color.lerp(textSecondary, other.textSecondary, t)!,
      textTertiary: Color.lerp(textTertiary, other.textTertiary, t)!,
      surfaceElevated: Color.lerp(surfaceElevated, other.surfaceElevated, t)!,
      border: Color.lerp(border, other.border, t)!,
      success: Color.lerp(success, other.success, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
      info: Color.lerp(info, other.info, t)!,
    );
  }
}

/// Accesso conciso ai ruoli estesi: `context.appColors.textSecondary`.
extension ThemeAccess on BuildContext {
  AppColors get appColors => Theme.of(this).extension<AppColors>()!;
  ChartColors get chartColors => Theme.of(this).extension<ChartColors>()!;
  ChartMetrics get chartMetrics => Theme.of(this).extension<ChartMetrics>()!;
}

// ═══ COLOR SCHEME ═════════════════════════════════════════════════════════════

abstract final class AppColorSchemes {
  static const light = ColorScheme(
    brightness: Brightness.light,
    primary: Palette.primaryLight,
    onPrimary: Color(0xFFFFFFFF),
    primaryContainer: Color(0xFFDCE8FD),
    onPrimaryContainer: Color(0xFF16357A),
    secondary: Palette.secondaryLight,
    onSecondary: Color(0xFFFFFFFF),
    secondaryContainer: Color(0xFFD5F2EC),
    onSecondaryContainer: Color(0xFF00382F),
    tertiary: Palette.textSecondaryLight,
    onTertiary: Color(0xFFFFFFFF),
    tertiaryContainer: Palette.surfaceVariantLight,
    onTertiaryContainer: Palette.textPrimaryLight,
    error: Palette.errorLight,
    onError: Color(0xFFFFFFFF),
    errorContainer: Color(0xFFFBE4E2),
    onErrorContainer: Color(0xFF5C1610),
    surface: Palette.surfaceLight,
    onSurface: Palette.textPrimaryLight,
    surfaceContainerLowest: Color(0xFFFFFFFF),
    surfaceContainerLow: Palette.backgroundLight,
    surfaceContainer: Palette.surfaceVariantLight,
    surfaceContainerHigh: Color(0xFFEAEDF2),
    surfaceContainerHighest: Color(0xFFE3E7ED),
    onSurfaceVariant: Palette.textSecondaryLight,
    outline: Palette.dividerLight,
    outlineVariant: Color(0xFFF0F2F5),
    shadow: Color(0xFF0E1116),
    scrim: Color(0xFF0E1116),
    inverseSurface: Palette.surfaceDark,
    onInverseSurface: Palette.textPrimaryDark,
    inversePrimary: Palette.primaryDark,
    // surfaceTint trasparente: il tono automatico di M3 sporca le superfici e
    // rende i grafici meno leggibili sulle card.
    surfaceTint: Color(0x00000000),
  );

  static const dark = ColorScheme(
    brightness: Brightness.dark,
    primary: Palette.primaryDark,
    onPrimary: Color(0xFF0C1A38),
    primaryContainer: Color(0xFF1E489F),
    onPrimaryContainer: Color(0xFFDCE8FD),
    secondary: Palette.secondaryDark,
    onSecondary: Color(0xFF00241E),
    secondaryContainer: Color(0xFF00463A),
    onSecondaryContainer: Color(0xFFD5F2EC),
    tertiary: Palette.textSecondaryDark,
    onTertiary: Color(0xFF0C0E11),
    tertiaryContainer: Palette.surfaceVariantDark,
    onTertiaryContainer: Palette.textPrimaryDark,
    error: Palette.errorDark,
    onError: Color(0xFF3A0A06),
    errorContainer: Color(0xFF6B1E17),
    onErrorContainer: Color(0xFFFBE4E2),
    surface: Palette.surfaceDark,
    onSurface: Palette.textPrimaryDark,
    surfaceContainerLowest: Palette.backgroundDark,
    surfaceContainerLow: Color(0xFF121418),
    surfaceContainer: Palette.surfaceVariantDark,
    surfaceContainerHigh: Palette.surfaceElevatedDark,
    surfaceContainerHighest: Color(0xFF2B3038),
    onSurfaceVariant: Palette.textSecondaryDark,
    outline: Palette.dividerDark,
    outlineVariant: Color(0xFF1F232A),
    shadow: Color(0xFF000000),
    scrim: Color(0xFF000000),
    inverseSurface: Palette.surfaceLight,
    onInverseSurface: Palette.textPrimaryLight,
    inversePrimary: Palette.primaryLight,
    surfaceTint: Color(0x00000000),
  );
}

// ═══ THEME DATA ═══════════════════════════════════════════════════════════════

abstract final class AppTheme {
  static ThemeData light() => _build(
        AppColorSchemes.light,
        AppColors.light,
        ChartColors.light,
        Palette.backgroundLight,
      );

  static ThemeData dark() => _build(
        AppColorSchemes.dark,
        AppColors.dark,
        ChartColors.dark,
        Palette.backgroundDark,
      );

  static ThemeData _build(
    ColorScheme scheme,
    AppColors appColors,
    ChartColors chartColors,
    Color background,
  ) {
    final text = AppTypography.textTheme(appColors.textPrimary, appColors.textSecondary);
    final isDark = scheme.brightness == Brightness.dark;

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: background,
      textTheme: text,
      fontFamily: AppTypography.fontFamily,
      splashFactory: InkSparkle.splashFactory,
      extensions: [appColors, chartColors, const ChartMetrics()],

      // ── card ────────────────────────────────────────────────────────────────
      // Piatte per default: la separazione la fa il colore della superficie più
      // un bordo capillare, non l'ombra.
      cardTheme: CardThemeData(
        color: scheme.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(
          borderRadius: Radii.brMd,
          side: BorderSide(color: appColors.border),
        ),
      ),

      // ── bottoni ─────────────────────────────────────────────────────────────
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: scheme.primary,
          foregroundColor: scheme.onPrimary,
          // 52: l'altezza dei bottoni di conferma nei fogli, comoda per il pollice
          minimumSize: const Size(64, 52),
          padding: const EdgeInsets.symmetric(horizontal: Space.x5),
          shape: const RoundedRectangleBorder(borderRadius: Radii.brMd),
          textStyle: AppTypography.callout,
          elevation: 0,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: scheme.primary,
          minimumSize: const Size(48, 44),
          padding: const EdgeInsets.symmetric(horizontal: Space.x3),
          textStyle: AppTypography.callout,
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: appColors.textPrimary,
          minimumSize: const Size(64, 48),
          side: BorderSide(color: scheme.outline),
          shape: const RoundedRectangleBorder(borderRadius: Radii.brMd),
          textStyle: AppTypography.callout,
        ),
      ),

      // ── navigazione ─────────────────────────────────────────────────────────
      // Etichette sempre visibili: la sola icona aumenta gli errori di tocco.
      navigationBarTheme: NavigationBarThemeData(
        height: 56,
        backgroundColor: scheme.surface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        indicatorColor: scheme.primary.withValues(alpha: isDark ? 0.20 : 0.10),
        indicatorShape: const RoundedRectangleBorder(borderRadius: Radii.brFull),
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final active = states.contains(WidgetState.selected);
          return AppTypography.caption.copyWith(
            fontSize: 11,
            fontWeight: active ? FontWeight.w600 : FontWeight.w500,
            color: active ? scheme.primary : appColors.textSecondary,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final active = states.contains(WidgetState.selected);
          return IconThemeData(
            size: 24,
            color: active ? scheme.primary : appColors.textSecondary,
          );
        }),
      ),

      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: scheme.primary,
        foregroundColor: scheme.onPrimary,
        elevation: 3,
        focusElevation: 3,
        hoverElevation: 4,
        highlightElevation: 2,
        shape: const RoundedRectangleBorder(borderRadius: Radii.brFull),
        sizeConstraints: const BoxConstraints.tightFor(width: 56, height: 56),
      ),

      // ── segmenti (periodi 7g / 30g / 90g / 1a) ──────────────────────────────
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: ButtonStyle(
          backgroundColor: WidgetStateProperty.resolveWith((states) =>
              states.contains(WidgetState.selected)
                  ? scheme.surface
                  : Colors.transparent),
          foregroundColor: WidgetStateProperty.resolveWith((states) =>
              states.contains(WidgetState.selected)
                  ? appColors.textPrimary
                  : appColors.textSecondary),
          textStyle: WidgetStateProperty.resolveWith((states) =>
              AppTypography.label.copyWith(
                fontWeight: states.contains(WidgetState.selected)
                    ? FontWeight.w600
                    : FontWeight.w500,
              )),
          side: WidgetStateProperty.all(BorderSide.none),
          shape: WidgetStateProperty.all(
            const RoundedRectangleBorder(borderRadius: Radii.brFull),
          ),
          minimumSize: WidgetStateProperty.all(const Size(52, 36)),
        ),
      ),

      // ── fogli e dialoghi ────────────────────────────────────────────────────
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: scheme.surface,
        surfaceTintColor: Colors.transparent,
        modalBackgroundColor: scheme.surface,
        elevation: 0,
        modalElevation: 0,
        shape: const RoundedRectangleBorder(borderRadius: Radii.sheet),
        clipBehavior: Clip.antiAlias,
        dragHandleColor: appColors.textTertiary.withValues(alpha: 0.4),
        dragHandleSize: const Size(36, 4),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: appColors.surfaceElevated,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        shape: const RoundedRectangleBorder(borderRadius: Radii.brLg),
        titleTextStyle: text.titleLarge,
        contentTextStyle: text.bodyMedium,
      ),

      // ── campi ───────────────────────────────────────────────────────────────
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: isDark ? Palette.surfaceVariantDark : Palette.surfaceVariantLight,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: Space.x4,
          vertical: Space.x3,
        ),
        border: const OutlineInputBorder(
          borderRadius: Radii.brSm,
          borderSide: BorderSide.none,
        ),
        enabledBorder: const OutlineInputBorder(
          borderRadius: Radii.brSm,
          borderSide: BorderSide.none,
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: Radii.brSm,
          borderSide: BorderSide(color: scheme.primary, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: Radii.brSm,
          borderSide: BorderSide(color: scheme.error, width: 1.5),
        ),
        labelStyle: AppTypography.label.copyWith(color: appColors.textSecondary),
        hintStyle: AppTypography.body.copyWith(color: appColors.textTertiary),
        errorStyle: AppTypography.caption.copyWith(color: scheme.error),
      ),

      // ── chrome ──────────────────────────────────────────────────────────────
      appBarTheme: AppBarTheme(
        backgroundColor: background,
        surfaceTintColor: Colors.transparent,
        foregroundColor: appColors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: text.headlineSmall,
        toolbarHeight: 56,
      ),
      dividerTheme: DividerThemeData(
        color: scheme.outline,
        thickness: 1,
        space: 1,
      ),
      listTileTheme: ListTileThemeData(
        contentPadding: const EdgeInsets.symmetric(
          horizontal: Space.x4,
          vertical: Space.x1,
        ),
        minVerticalPadding: Space.x3,
        titleTextStyle: text.bodyLarge,
        subtitleTextStyle: text.bodySmall,
        iconColor: appColors.textSecondary,
        shape: const RoundedRectangleBorder(borderRadius: Radii.brSm),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: isDark ? Palette.surfaceVariantDark : Palette.surfaceVariantLight,
        side: BorderSide.none,
        labelStyle: AppTypography.label.copyWith(color: appColors.textPrimary),
        padding: const EdgeInsets.symmetric(horizontal: Space.x3, vertical: Space.x1),
        shape: const RoundedRectangleBorder(borderRadius: Radii.brXs),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: scheme.inverseSurface,
        contentTextStyle: AppTypography.body.copyWith(color: scheme.onInverseSurface),
        actionTextColor: scheme.inversePrimary,
        behavior: SnackBarBehavior.floating,
        shape: const RoundedRectangleBorder(borderRadius: Radii.brMd),
        elevation: 3,
      ),
      tooltipTheme: TooltipThemeData(
        decoration: BoxDecoration(
          color: appColors.surfaceElevated,
          borderRadius: Radii.brSm,
          border: Border.all(color: appColors.border),
          boxShadow: [
            BoxShadow(
              color: scheme.shadow.withValues(alpha: isDark ? 0.45 : 0.10),
              blurRadius: 12,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        textStyle: AppTypography.caption.copyWith(color: appColors.textPrimary),
        padding: const EdgeInsets.symmetric(horizontal: Space.x3, vertical: Space.x2),
        // Nessun ritardo al tocco: il tooltip di un grafico deve seguire il dito.
        waitDuration: Duration.zero,
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: scheme.primary,
        linearTrackColor: isDark
            ? Palette.surfaceVariantDark
            : Palette.surfaceVariantLight,
        circularTrackColor: isDark
            ? Palette.surfaceVariantDark
            : Palette.surfaceVariantLight,
      ),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith((s) =>
            s.contains(WidgetState.selected) ? scheme.onPrimary : scheme.surface),
        trackColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected)
            ? scheme.primary
            : (isDark ? Palette.surfaceVariantDark : Palette.surfaceVariantLight)),
        trackOutlineColor: WidgetStateProperty.resolveWith((s) =>
            s.contains(WidgetState.selected) ? Colors.transparent : scheme.outline),
      ),

      // ── transizioni ─────────────────────────────────────────────────────────
      pageTransitionsTheme: const PageTransitionsTheme(builders: {
        TargetPlatform.android: PredictiveBackPageTransitionsBuilder(),
        TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
      }),
    );
  }
}
