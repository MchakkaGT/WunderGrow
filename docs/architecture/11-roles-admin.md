# Role System & Admin Dashboard

WunderGrow supports four user roles with different access levels and UI surfaces.

---

## Role Definitions

| Role | Created By | Login Method | Tab Access | Admin Dashboard |
|------|-----------|-------------|-----------|----------------|
| `individual` | Self | Email / password | Farm, Learn, Shop, Badges, Settings | No |
| `teacher` | Self | Email / password | Admin, Settings | Yes |
| `parent` | Self | Email / password | Admin, Settings | Yes |
| `student` | Teacher | Username / password | Farm, Learn, Shop, Badges, Settings | No |

Role is written once at account creation (`users/{uid}/role`) and never changes. Sign-in enforces role matching — selecting "School" on the landing screen and attempting to sign in with an individual-role account returns an error.

---

## Role Detection

`hooks/use-role.ts` reads `userData.role` and returns convenience booleans:

```ts
const { isTeacher, isParent, isStudent, isIndividual, isAdmin } = useRole(userData)
// isAdmin = isTeacher || isParent
```

`isAdmin` gates the Admin tab and hides the Farm/Learn/Shop/Badges tabs in `app/(tabs)/_layout.tsx`.

---

## Student Accounts

Students log in via `app/(auth)/student-login.tsx`, which takes a username and password. The screen constructs the pseudo-email `{username}@student.wundergrow.com` and calls `signIn` with `expectedRole: 'student'`.

Students have:
- A `teacherId` field linking them to the creating teacher
- An optional `groupId` for class groupings
- Full access to Farm, Learn, Shop, Badges tabs
- Leaderboard filtered to their group

Students **cannot** change their own username or email. Password changes require the teacher to reset via the admin dashboard.

---

## Admin Dashboard (`app/(tabs)/admin.tsx`)

The admin screen is the sole tab visible to teachers and parents. Its responsibilities differ by role:

### Teacher View

- **Group Management**: Create and name class groups; assign students to groups
- **Student Creation**: Enter a username and temporary password; calls `createStudentUser(username, password, teacherUid, groupId)`
- **Student List**: View all students in each group with their current XP, level, and modulesCompleted
- **Progress Monitoring**: See which modules each student has completed; identify students who are stuck

### Parent View

- **Child List**: View all child accounts linked to the parent's `uid`
- **Progress Cards**: Each child's XP, level, badges unlocked, and last active timestamp
- No group or student-creation controls

### Data Access

The admin dashboard reads:
- `role_directories/student/{uid}` — to enumerate students by teacher
- `leaderboard/{uid}` — for XP/level/progress without requiring full profile read access
- `users/{uid}/completedLevels` — gated by Firebase Security Rules to the owning user and their teacher

---

## Firebase Security Rules Overview

The rules enforce the following access pattern (conceptual summary — see the Firebase console for the actual rules):

| Node | Read | Write |
|------|------|-------|
| `users/{uid}` | Owner only | Owner only |
| `users/{uid}/completedLevels` | Owner + teacher with matching teacherId | Owner only |
| `leaderboard/{uid}` | All authenticated users | Owner only |
| `userBadges/{uid}` | All authenticated users | Owner only |
| `role_directories/student/{uid}` | Teacher whose uid matches teacherId | Server only (via Admin SDK) |
| `modules/` | All authenticated users | Admin SDK only |

---

## Teacher → Student Relationship

```
Teacher (uid: T1)
├── creates Student A  → users/A: { teacherId: T1, groupId: G1 }
├── creates Student B  → users/B: { teacherId: T1, groupId: G1 }
└── creates Student C  → users/C: { teacherId: T1, groupId: G2 }

Group G1: [A, B]
Group G2: [C]
```

The teacher can query `role_directories/student` filtered by `teacherId == T1` to list their students. Group membership is stored in each student's profile rather than in a separate groups node, which simplifies reads at the cost of making group renames a fan-out write.
