/**
 * scripts/seedModules.ts
 *
 * Seed Firebase Realtime Database with modules.json
 *
 * Run:
 *   npx ts-node scripts/seedModules.ts
 */

import { createRequire } from 'module';

// ── Setup ESM-compatible helpers ──────────────────────────────────────────────
const require = createRequire(import.meta.url);

// ── Load dependencies (CommonJS-safe) ─────────────────────────────────────────
const admin = require('firebase-admin');

// This script writes to the configured database. Use a project you control.
// Application Default Credentials come from the runtime identity or from
// GOOGLE_APPLICATION_CREDENTIALS pointing to a private file outside this repository.
const databaseURL = process.env.FIREBASE_DATABASE_URL;
if (!databaseURL?.trim()) {
  throw new Error('Set FIREBASE_DATABASE_URL to your own Firebase Realtime Database URL.');
}

const modulesData = require('../data/modules.json');

// ── Initialize Firebase ───────────────────────────────────────────────────────
admin.initializeApp({
  credential: admin.credential.applicationDefault(),
  databaseURL,
});

const db = admin.database();

// ── Serializers ───────────────────────────────────────────────────────────────
function serializeOptions(options: string[]): Record<string, string> {
  return Object.fromEntries(options.map((o, i) => [i, o]));
}

function serializeContent(type: string, content: any): any {
  if (type === 'lesson') {
    const pages: Record<string, any> = {};
    (content.pages ?? []).forEach((page: any, i: number) => {
      pages[i] = page;
    });
    return { pages };
  }

  if (type === 'quiz') {
    const questions: Record<string, any> = {};
    (content.questions ?? []).forEach((q: any, i: number) => {
      questions[i] = {
        ...q,
        options: serializeOptions(q.options ?? []),
      };
    });
    return { questions };
  }

  if (type === 'matching') {
    const pairs: Record<string, any> = {};
    (content.pairs ?? []).forEach((p: any) => {
      pairs[p.id] = p;
    });
    return {
      instruction: content.instruction ?? '',
      pairs,
    };
  }

  return content;
}

function serializeLevels(levels: any[]): Record<string, any> {
  const obj: Record<string, any> = {};

  levels.forEach((level: any, index: number) => {
    const { content, ...rest } = level;

    obj[level.id] = {
      ...rest,
      orderIndex: index,
      content: serializeContent(level.type, content),
    };
  });

  return obj;
}

// ── Main Seeder ───────────────────────────────────────────────────────────────
async function seed() {
  console.log('🌱 Seeding modules...\n');

  const modulesObj: Record<string, any> = {};

  for (const module of modulesData.modules) {
    modulesObj[module.id] = {
      id: module.id,
      title: module.title,
      topic: module.topic ?? '',
      orderIndex:
        module.orderIndex ?? modulesData.modules.indexOf(module),
      levels: serializeLevels(module.levels),
    };

    console.log(
      `✔ ${module.id}: ${module.title} (${module.levels.length} levels)`
    );
  }

  await db.ref('modules').set(modulesObj);

  console.log(
    `\n✅ Successfully seeded ${Object.keys(modulesObj).length} modules.`
  );

  process.exit(0);
}

// ── Run ───────────────────────────────────────────────────────────────────────
seed().catch((err) => {
  console.error('\n❌ Seed failed:', err);
  process.exit(1);
});