// generate-translations.js
// Translates i18n/en.json into all supported languages using the
// Google Cloud Translation API (free tier: 500K chars/month).
//
// SETUP (one-time):
//   1. Go to https://console.cloud.google.com
//   2. Create a project, enable "Cloud Translation API"
//   3. Create an API key under APIs & Services > Credentials
//   4. Set the env var: export GOOGLE_TRANSLATE_KEY=your_key_here
//
// USAGE:
//   node scripts/generate-translations.js
//
// ADDING NEW STRINGS LATER:
//   1. Add the key/value to i18n/en.json
//   2. Run this script again — it retranslates everything

const fs = require('fs');
const path = require('path');

const API_KEY = process.env.GOOGLE_TRANSLATE_KEY;
if (!API_KEY) {
  console.error('Error: GOOGLE_TRANSLATE_KEY environment variable is not set.');
  console.error('See instructions at the top of this file.');
  process.exit(1);
}

const TARGET_LANGS = ['es', 'fr', 'de', 'pt', 'zh-CN'];
// Map Google lang codes back to the app's lang codes
const LANG_CODE_MAP = { 'zh-CN': 'zh' };

const en = require('../i18n/en.json');

async function translateBatch(texts, targetLang) {
  const res = await fetch(
    `https://translation.googleapis.com/language/translate/v2?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: texts, source: 'en', target: targetLang, format: 'text' }),
    }
  );
  const data = await res.json();
  if (data.error) throw new Error(`Google API error: ${data.error.message}`);
  return data.data.translations.map((t) => t.translatedText);
}

async function main() {
  const keys = Object.keys(en);
  const values = Object.values(en);

  const result = { en };

  for (const googleLang of TARGET_LANGS) {
    const appLang = LANG_CODE_MAP[googleLang] ?? googleLang;
    process.stdout.write(`Translating ${keys.length} strings to ${appLang} (${googleLang})...`);

    const translated = await translateBatch(values, googleLang);
    result[appLang] = Object.fromEntries(keys.map((k, i) => [k, translated[i]]));
    console.log(' done');
  }

  // Build the translations.ts file (no JSON import — strings are inlined)
  const enEntries = Object.entries(en)
    .map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`)
    .join('\n');

  const langEntries = TARGET_LANGS.map((googleLang) => {
    const appLang = LANG_CODE_MAP[googleLang] ?? googleLang;
    const entries = Object.entries(result[appLang])
      .map(([k, v]) => `    ${k}: ${JSON.stringify(v)},`)
      .join('\n');
    return `  ${appLang}: {\n${entries}\n  },`;
  }).join('\n');

  const output =
    `// ⚠️  AUTO-GENERATED — do not edit by hand.\n` +
    `// To add/update translations:\n` +
    `//   1. Add the key/value to i18n/en.json AND to the \'en\' object below\n` +
    `//   2. Run: node scripts/generate-translations.js\n\n` +
    `const en = {\n${enEntries}\n} as const;\n\n` +
    `export type TranslationKey = keyof typeof en;\n\n` +
    `type LangDict = Record<TranslationKey, string>;\n\n` +
    `export const translations: Record<string, LangDict> = {\n` +
    `  en,\n` +
    `${langEntries}\n` +
    `};\n`;

  const outPath = path.join(__dirname, '../i18n/translations.ts');
  fs.writeFileSync(outPath, output, 'utf8');
  console.log(`\n✓ Written to ${outPath}`);
  console.log(`  ${keys.length} strings × ${TARGET_LANGS.length} languages`);
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
