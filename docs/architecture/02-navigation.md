# Navigation & Routing

WunderGrow uses **expo-router v6**, which converts the `app/` directory into a route tree. Every file in `app/` is a route; folders organize shared layouts.

---

## Route Tree

```
app/
├── _layout.tsx            ← Root layout (auth gate, font loading, providers)
├── (auth)/
│   ├── _layout.tsx        ← Stack navigator for auth screens
│   ├── index.tsx          ← Role-selection landing screen
│   ├── login.tsx          ← Email/password login
│   ├── register.tsx       ← New account creation
│   ├── student-login.tsx  ← Username-based login for students
│   └── verify.tsx         ← Email verification holding screen
├── (tabs)/
│   ├── _layout.tsx        ← Bottom tab bar
│   ├── index.tsx          ← Farm (default tab)
│   ├── modules.tsx        ← Lesson/module browser
│   ├── shop.tsx           ← In-game shop
│   ├── badges.tsx         ← Badge showcase + leaderboard
│   ├── admin.tsx          ← Teacher / parent dashboard
│   └── settings.tsx       ← User preferences
├── lesson.tsx             ← Lesson viewer (modal stack screen)
├── quiz.tsx               ← Quiz viewer (modal stack screen)
└── interactive.tsx        ← Drag-drop / matching activity (modal)
```

Parenthesized folders (`(auth)`, `(tabs)`) are **route groups**: they share a layout file but the folder name does not appear in the URL. A user navigating to the farm sees the path `/`, not `/(tabs)/index`.

---

## Root Layout — `app/_layout.tsx`

The root layout is the first component mounted. It:

1. Loads the Nunito font family with `useFonts`.
2. Initializes Firebase auth via `onAuthChange` and stores the current user.
3. Reads `darkModeOverride` and `languageCode` from AsyncStorage to restore user preferences before the first render.
4. Wraps the entire tree in `ThemeContextProvider` and `LanguageContextProvider`.
5. Renders `RootLayoutInner`, which handles auth-based redirects.

### Auth Routing Logic (`RootLayoutInner`)

```
authLoading → show splash / nothing

user is null
  → redirect to /(auth)/

user exists, not email-verified, role is NOT student or child
  → redirect to /(auth)/verify

user exists and verified (or student/child)
  → render (tabs) stack
```

Students and children bypass email verification because they sign in with teacher-issued credentials that have no real email address.

---

## Tab Layout — `app/(tabs)/_layout.tsx`

Renders a `<Tabs>` navigator (bottom tab bar) with six entries:

| Tab | Route | Visibility |
|-----|-------|-----------|
| Farm | `(tabs)/index` | All non-admin users |
| Learn | `(tabs)/modules` | Non-admin users |
| Shop | `(tabs)/shop` | Non-admin users |
| Badges | `(tabs)/badges` | Non-admin users |
| Admin | `(tabs)/admin` | Teachers and parents only |
| Settings | `(tabs)/settings` | All users |

The Farm tab badge displays `readyCount` — the number of trays with beetles ready to harvest — using a red notification dot.

Admin-irrelevant tabs (Learn, Shop, Badges) are hidden when the user's role is `teacher` or `parent` via `tabBarButton: () => null`.

---

## Modal Stack Screens

`lesson.tsx`, `quiz.tsx`, and `interactive.tsx` live at the root of `app/` and are pushed onto the stack as full-screen modals. They receive their content via route params:

```ts
// Navigating to a lesson
router.push({ pathname: '/lesson', params: { moduleId: 'module1', levelId: 'mod1-L1' } })
```

These screens have no tab bar and slide in over the tab layout, preserving the tab state underneath.

---

## Deep Linking

`app.json` configures the Expo scheme and universal links. expo-router automatically converts the file-based routes into a deep-link manifest, so external links like `wundergrow://lesson?moduleId=module1&levelId=mod1-L1` open directly to the correct screen.
