# Authentication & Role System

WunderGrow uses Firebase Authentication (email/password) for identity. A role stored in the Realtime Database controls which screens and features a user can access.

---

## Roles

| Role | How Created | Email Verification | Notes |
|------|------------|-------------------|-------|
| `individual` | Self-registration | Required | Standalone learner |
| `teacher` | Self-registration | Required | Gets admin dashboard |
| `parent` | Self-registration | Required | Gets admin dashboard |
| `student` | Created by teacher | Bypassed | Uses pseudo-email |

Role is written to `users/{uid}/role` at account creation and checked on every sign-in. Attempting to sign in with a role that does not match the stored role returns an error.

---

## Auth Flow

```
┌─────────────────────────────────────────┐
│           (auth)/index.tsx              │
│   Choose: School / Parent / Individual  │
└────────────┬────────────┬───────────────┘
             │            │
      School path    Individual / Parent path
             │            │
   ┌─────────▼──────┐  ┌──▼─────────────────┐
   │ teacher login  │  │  login.tsx          │
   │ or             │  │  email + password   │
   │ student-login  │  │  + role enforcement │
   └─────────┬──────┘  └──────────┬──────────┘
             │                    │
             └────────┬───────────┘
                      │ Firebase signInWithEmailAndPassword
                      ▼
              signIn() in firebase.ts
              - Calls signInWithEmailAndPassword
              - Reads users/{uid}/role from DB
              - Throws if role !== expectedRole
                      │
                      ▼
              app/_layout.tsx onAuthChange
              - emailVerified check
              - student/child → skip verify
              - Redirect to (tabs) or (auth)/verify
```

---

## Student Account Creation

Teachers create student accounts from the admin dashboard. The flow calls `createStudentUser(username, password, teacherUid, groupId)` in `services/firebase.ts`:

1. Constructs a pseudo-email: `username@student.wundergrow.com`
2. Calls `createUserWithEmailAndPassword` with that email
3. Writes `users/{uid}` with role `student`, `teacherId`, and optional `groupId`
4. Writes `leaderboard/{uid}` entry
5. Writes `role_directories/student/{uid}` for teacher lookups

Student accounts never receive an email — the pseudo-email exists solely to satisfy Firebase Auth's requirement.

---

## Firebase Auth Functions (`services/firebase.ts`)

| Function | Description |
|----------|-------------|
| `signIn(email, password, expectedRole?)` | Signs in and validates role match |
| `signUp(email, password, role)` | Creates account and initializes all DB nodes |
| `createStudentUser(username, password, teacherUid, groupId?)` | Teacher-side student creation |
| `sendPasswordReset(email)` | Triggers Firebase password reset email |
| `reloadUser(user)` | Refreshes `emailVerified` flag from Firebase |
| `resendVerification(user)` | Sends another verification email |
| `signOut()` | Firebase sign out |
| `onAuthChange(callback)` | Subscribes to auth state; call in root layout |

---

## Initial Database Nodes Written on `signUp`

```
users/{uid}: {
  email, role, createdAt,
  xp: 0, level: 1, farmName: 'My Farm',
  coins: 0, moduleProgress: 0,
  perfectQuizzes: 0, purchaseCount: 0,
  ownedUpgrades: {},
  modules: { module1: false, ..., module10: false },
  preferences: { notifications: true, sound: true, language: 'en', darkMode: false }
}

leaderboard/{uid}: { uid, xp: 0, level: 1, farmName: 'My Farm', modulesCompleted: 0 }

userBadges/{uid}: {}

role_directories/{role}/{uid}: { email, createdAt }
```

---

## Email Verification Screen (`(auth)/verify.tsx`)

Users who register with individual, teacher, or parent roles are gated behind `verify.tsx` until they click the link in their confirmation email. The screen polls on demand (not automatically):

- `handleCheckVerification()` — calls `reloadUser()`, then checks `user.emailVerified`. If true, the root layout re-evaluates and redirects to `(tabs)`.
- `handleResend()` — calls `resendVerification()`.
- `handleLogout()` — signs out and returns to `(auth)`.

Students and children are redirected past this screen entirely — their `emailVerified` status is irrelevant because `_layout.tsx` short-circuits the check for those roles.
