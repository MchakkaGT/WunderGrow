import { Platform } from 'react-native';

// ── WunderGrubs brand palette (from stakeholder mood board) ──────────────────
// Primary brand colours: teal #21B5BC, red #EE2D35, coral #FC5D59,
// white #FEFEFE, golden yellow #FFBD59. The original sage-green palette has
// been remapped to teal so existing semantic names (pastelBg, pastelLight,
// pastelMid, primary, primaryDark, primaryDeep) cascade across the app
// without renaming dozens of style references.
const tintColorLight = '#21B5BC';   // brand teal for light mode
const tintColorDark  = '#4DD4DA';   // brighter teal for dark mode contrast

export const Colors = {
  light: {
    text: '#0F4A4D',                // deep teal text on white
    background: '#FEFEFE',          // mood-board white
    tint: tintColorLight,
    icon: '#1A8A8F',                // medium teal icon
    tabIconDefault: '#7FCDD0',      // muted teal default
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#E8F4F5',                // cool off-white
    background: '#0E1718',          // deep teal-tinted dark bg
    tint: tintColorDark,
    icon: '#7FCDD0',                // teal accent for icons
    tabIconDefault: '#9CA3AF',      // neutral gray default
    tabIconSelected: tintColorDark,
  },
};

export const WunderGrowColors = {
  // ── Brand teal spectrum (lightest bg → darkest accent) ───────────────────
  pastelBg:       '#ECF8F9',  // very light teal page background
  pastelLight:    '#C8EBED',  // light teal cards / surfaces
  pastelMid:      '#7FCDD0',  // medium teal secondary elements
  primary:        '#21B5BC',  // brand teal — primary buttons / icons
  primaryDark:    '#1A8A8F',  // darker teal — headings, emphasis
  primaryDeep:    '#0F4A4D',  // deepest teal — small accent icons / titles

  // ── Warm accents from brand palette ──────────────────────────────────────
  accent:         '#FFBD59',  // golden yellow accent (coins, stars)
  accentSoft:     '#FFF1D9',  // soft yellow surface
  accentDeep:     '#B8860B',  // deeper amber for text on light yellow
  accentBgDark:   '#3D2D08',  // dark amber bg for badges in dark mode
  accentBorderDark:'#7A5E0E', // dark amber border in dark mode

  red:            '#EE2D35',  // bold brand red — alerts, incorrect, badges
  redSoft:        '#FDE6E7',  // soft red surface (incorrect / error bg)
  redDark:        '#B82329',  // deeper red for text on light bg
  redBgDark:      '#3D1A1B',  // dark red bg for dark-mode error/incorrect
  redBorderDark:  '#6B2A2D',  // dark red border in dark mode

  coral:          '#FC5D59',  // warm coral — secondary accent
  coralSoft:      '#FFE5E4',  // soft coral surface

  // ── Status / feedback ────────────────────────────────────────────────────
  locked:         '#D6E4E5',  // muted teal-gray for locked items
  lockedText:     '#7A9094',
  correct:        '#21B5BC',  // brand teal reads as positive
  correctSoft:    '#DDF4F5',  // soft teal surface for "correct" feedback
  correctText:    '#0E7C81',  // accessible deep teal text on light bg
  correctBgDark:  '#0E2426',  // dark teal bg for dark-mode correct feedback
  correctBorderDark:'#1A4549',// dark teal border in dark mode
  incorrect:      '#EE2D35',  // brand red for wrong answers
  incorrectSoft:  '#FDE6E7',  // soft red surface (light mode)

  white:          '#FEFEFE',

  // ── Tip / info boxes ─────────────────────────────────────────────────────
  tipBg:          '#ECF8F9',
  tipBorder:      '#9EDADD',
  tipBgDark:      '#0E2426',
  tipBorderDark:  '#1A4549',

  // ── Card-specific surfaces ───────────────────────────────────────────────
  cardBg:         '#FFFFFF',
  cardBorder:     '#C8EBED',
  cardBgDark:     '#1A1F20',
  cardBorderDark: '#2A3536',

  // ── Generic dark-mode helpers (used by per-screen overrides) ─────────────
  bgDark:         '#0E1718',
  textDark:       '#E8F4F5',
  mutedDark:      '#9CA3AF',
  borderDark:     '#2A3536',
};

// Brand mood board specifies Lovelo (title), Acherus Grotesque (subtitle/body),
// and Bakerie (quote). Those are paid fonts not currently bundled with the
// project — Nunito is kept as the runtime font (rounded sans-serif, similar
// spirit to Acherus Grotesque). Replace these family names if/when the
// licensed font files are added to assets.
export const Fonts = Platform.select({
  ios: {
    sans: 'Nunito',
    serif: 'ui-serif',
    rounded: 'Nunito',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'Nunito',
    serif: 'serif',
    rounded: 'Nunito',
    mono: 'monospace',
  },
  web: {
    sans: "'Nunito', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'Nunito', 'SF Pro Rounded', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
