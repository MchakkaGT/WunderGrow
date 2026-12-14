# Architecture Documentation

| # | File | Contents |
|---|------|----------|
| 1 | [01-overview.md](01-overview.md) | High-level system diagram, directory map, tech stack, key architectural decisions |
| 2 | [02-navigation.md](02-navigation.md) | expo-router file-based routing, screen hierarchy, auth gate, deep linking |
| 3 | [03-authentication.md](03-authentication.md) | Firebase Auth, role enforcement, student account creation, email verification |
| 4 | [04-firebase-schema.md](04-firebase-schema.md) | Full Realtime Database node map, type definitions, leaderboard mirror rationale |
| 5 | [05-farm-simulation.md](05-farm-simulation.md) | Lifecycle stages, tick engine, planting/feeding/harvesting, harvest reward formula |
| 6 | [06-farm-environment.md](06-farm-environment.md) | Temperature/humidity/food scoring, growth multiplier formula, UI controls |
| 7 | [07-state-management.md](07-state-management.md) | Hook architecture, Context providers, AsyncStorage, data flow diagram |
| 8 | [08-modules-content.md](08-modules-content.md) | Module/level structure, lesson viewer, quiz flow, interactive activities, progress tracking |
| 9 | [09-shop-upgrades.md](09-shop-upgrades.md) | Food items, equipment upgrades, purchase validation, level/module gating |
| 10 | [10-badges-leaderboard.md](10-badges-leaderboard.md) | Badge definitions, auto-unlock mechanism, leaderboard data structure and sync |
| 11 | [11-roles-admin.md](11-roles-admin.md) | Role definitions, admin dashboard, teacher→student relationship, Firebase Security Rules |
| 12 | [12-i18n-theming.md](12-i18n-theming.md) | Translation key system, `useTranslation` hook, dark/light theme, Nunito typography |
