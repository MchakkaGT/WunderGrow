# Internationalization & Theming

---

## Internationalization (i18n)

### Overview

All user-facing strings are externalized into `i18n/translations.ts`. No hardcoded English text appears in screen or component files (auth forms, tab labels, error messages, lesson navigation buttons, settings UI).

The active locale is managed by `LanguageContextProvider` in `contexts/language-context.tsx`.

### Translation Keys

Translations are a flat-to-nested TypeScript object keyed by locale code:

```ts
// i18n/translations.ts (simplified)
export const translations = {
  en: {
    auth: {
      loginTitle: 'Welcome Back',
      emailPlaceholder: 'Email address',
      passwordPlaceholder: 'Password',
      loginButton: 'Log In',
      // ...
    },
    farm: {
      readyToHarvest: 'Ready to harvest!',
      plantEgg: 'Plant Egg',
      // ...
    },
    // ...
  },
  // Additional locales added here
}
```

`i18n/en.json` is a static JSON export of the English strings used as a fallback reference.

### `useTranslation` Hook

`hooks/use-translation.ts` reads `languageCode` from `LanguageContextProvider` and returns a `t` function:

```ts
const { t } = useTranslation()
// t('auth.loginButton') → 'Log In'
```

If a key is missing in the active locale, the hook falls back to the English value. If English also lacks the key, it returns the key string itself.

### Language Selection

Users change language in `app/(tabs)/settings.tsx`. The new locale is passed to `setLanguage(code)` from `useLanguageContext()`, which:

1. Updates context state (triggers re-render of all components using `useTranslation`)
2. Persists to `AsyncStorage` under `@wundergrow/language`
3. On next launch, reads the persisted value before first render so there is no locale flash

### Current State

The translation infrastructure is complete. The English locale is fully populated. Additional locale content (Spanish and others) has not been written — the keys exist as stubs.

---

## Theming

### Color Palette

WunderGrubs brand colors defined in `constants/theme.ts`:

| Token | Value | Usage |
|-------|-------|-------|
| `primary` | `#0E7C81` | Buttons, tab bar active, headers |
| `primaryLight` | `#21B5BC` | Secondary highlights |
| `accent` | `#B82329` | Danger states, error badges, low-score indicators |
| `coin` | `#F5C518` | Coin icons, XP bar |
| `coral` | `#E8735A` | Warm accents |
| `background.light` | `#F9F9F9` | Light mode background |
| `background.dark` | `#1A1A2E` | Dark mode background |
| `surface.light` | `#FFFFFF` | Cards in light mode |
| `surface.dark` | `#252545` | Cards in dark mode |

### Dark Mode

Dark mode state is managed by `ThemeContextProvider` in `contexts/theme-context.tsx`.

```ts
const { colorScheme, darkModeOverride, setDarkModeOverride } = useThemeContext()
```

- `colorScheme` is `'light' | 'dark'` and is what components read for styling decisions
- By default it follows the system preference (`useColorScheme()` from React Native)
- `darkModeOverride` is `boolean | null`:
  - `null` → follow system
  - `true` → force dark
  - `false` → force light
- `setDarkModeOverride(bool)` persists the choice to `AsyncStorage` under `@wundergrow/darkMode`

### `ThemedText` and `ThemedView`

`components/ThemedText.tsx` and `components/ThemedView.tsx` are thin wrappers that read `colorScheme` from the theme context and apply the appropriate color or background token. Most screens use these instead of hardcoding colors, so the entire app switches theme instantly without a reload.

### Typography

The app uses **Nunito** from `@expo-google-fonts/nunito`. Weights used:

| Weight | Token | Typical Use |
|--------|-------|-------------|
| 400 Regular | `Nunito_400Regular` | Body text, descriptions |
| 600 SemiBold | `Nunito_600SemiBold` | Tab labels, button text |
| 700 Bold | `Nunito_700Bold` | Screen titles, module headers |
| 800 ExtraBold | `Nunito_800ExtraBold` | Score displays, coin counts |

Fonts are loaded in `app/_layout.tsx` via `useFonts`. The splash screen is held visible until font loading resolves.

---

## Settings Screen (`app/(tabs)/settings.tsx`)

The settings screen exposes the following controls, all persisted to both AsyncStorage and `users/{uid}/preferences` in Firebase:

| Setting | Type | Storage |
|---------|------|---------|
| Dark Mode | Toggle | AsyncStorage + Firebase |
| Language | Picker | AsyncStorage + Firebase |
| Notifications | Toggle | AsyncStorage + Firebase |
| Sound Effects | Toggle | AsyncStorage + Firebase |
| Farm Name | Text input | Firebase (`users/{uid}/farmName`) |

Farm name changes call `updateFarmName(uid, name)` and also update `leaderboard/{uid}/farmName` so the change appears in the leaderboard without delay.
