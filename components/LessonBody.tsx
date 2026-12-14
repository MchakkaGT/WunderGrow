/**
 * LessonBody — smart renderer for lesson page body text.
 *
 * Splits the raw body string into visual blocks:
 *   • Bullet list   (lines starting with "•")
 *   • Numbered list (lines starting with "1.", "2.", …)
 *   • Stat callout  (single line matching "Word: value" e.g. "Duration: 3–19 days")
 *   • Plain paragraph (everything else)
 *
 * Bullet and numbered items get visual cards; callouts get an accent box;
 * paragraphs run through AnnotatedText so terms are tappable.
 */

import { StyleSheet, Text, View } from 'react-native';

import { AnnotatedText } from '@/components/AnnotatedText';
import { useColorScheme } from '@/hooks/use-color-scheme';

// Emojis automatically prefixed to bullet items based on keyword matches.
const BULLET_EMOJIS: Array<[RegExp, string]> = [
  [/protein/i,     '💪'],
  [/water/i,       '💧'],
  [/fertiliz/i,    '🌱'],
  [/chitin/i,      '🧬'],
  [/waste/i,       '♻️'],
  [/egg/i,         '🥚'],
  [/larva|larvae/i,'🐛'],
  [/pupa/i,        '🫘'],
  [/beetle/i,      '🪲'],
  [/tray/i,        '📦'],
  [/plastic|bin/i, '🗑️'],
  [/automated|robot/i, '🤖'],
  [/temperature/i, '🌡️'],
  [/humidity/i,    '💦'],
  [/light/i,       '💡'],
  [/mold/i,        '🍄'],
  [/poultry|chicken/i, '🐔'],
  [/fish/i,        '🐟'],
  [/reptile/i,     '🦎'],
  [/pet/i,         '🐾'],
  [/wheat|bran|oat|grain|corn/i, '🌾'],
  [/potato|carrot|apple|lettuce|vegetable|cabbage/i, '🥕'],
  [/carbon|emission|greenhouse/i, '🌍'],
  [/land/i,        '🗺️'],
];

function emojiForBullet(text: string): string {
  for (const [pattern, emoji] of BULLET_EMOJIS) {
    if (pattern.test(text)) return emoji;
  }
  return '•';
}

// Stat-callout keywords — "Duration:", "Temperature:", etc.
const STAT_PATTERN = /^([A-Za-z &]+):\s*(.+)$/;

type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'bullets';   items: string[] }
  | { type: 'numbered';  items: string[] }
  | { type: 'stat';      label: string; value: string };

function parse(body: string): Block[] {
  const chunks = body.split(/\n\n+/).map(c => c.trim()).filter(Boolean);
  const blocks: Block[] = [];

  for (const chunk of chunks) {
    const lines = chunk.split('\n').map(l => l.trim()).filter(Boolean);

    // All lines start with "•" → bullet list
    if (lines.every(l => l.startsWith('•'))) {
      blocks.push({ type: 'bullets', items: lines.map(l => l.replace(/^•\s*/, '')) });
      continue;
    }

    // All lines start with a number + dot → numbered list
    if (lines.every(l => /^\d+\./.test(l))) {
      blocks.push({ type: 'numbered', items: lines.map(l => l.replace(/^\d+\.\s*/, '')) });
      continue;
    }

    // Single line matching "Label: value" → stat callout
    if (lines.length === 1) {
      const m = lines[0].match(STAT_PATTERN);
      if (m) {
        blocks.push({ type: 'stat', label: m[1], value: m[2] });
        continue;
      }
    }

    // Everything else → plain paragraph (joined with spaces if multiline)
    blocks.push({ type: 'paragraph', text: lines.join(' ') });
  }

  return blocks;
}

interface Props {
  body: string;
  accentColor: string;
}

export function LessonBody({ body, accentColor }: Props) {
  const dark = useColorScheme() === 'dark';

  const textColor   = dark ? '#cccccc' : '#3a3a3a';
  const cardBg      = dark ? '#2a2a2a' : '#f8f8f8';
  const cardBorder  = dark ? '#333333' : '#e8e8e8';
  const statBg      = dark ? accentColor + '25' : accentColor + '15';
  const statBorder  = dark ? accentColor + '50' : accentColor + '40';
  const numBg       = accentColor;

  const blocks = parse(body);

  return (
    <View style={styles.container}>
      {blocks.map((block, i) => {
        if (block.type === 'paragraph') {
          return (
            <AnnotatedText
              key={i}
              style={[styles.paragraph, { color: textColor }]}
              accentColor={accentColor}
            >
              {block.text}
            </AnnotatedText>
          );
        }

        if (block.type === 'bullets') {
          return (
            <View key={i} style={styles.listBlock}>
              {block.items.map((item, j) => {
                const emoji = emojiForBullet(item);
                return (
                  <View key={j} style={[styles.bulletRow, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                    <Text style={styles.bulletEmoji}>{emoji}</Text>
                    <AnnotatedText
                      style={[styles.bulletText, { color: textColor }]}
                      accentColor={accentColor}
                    >
                      {item}
                    </AnnotatedText>
                  </View>
                );
              })}
            </View>
          );
        }

        if (block.type === 'numbered') {
          return (
            <View key={i} style={styles.listBlock}>
              {block.items.map((item, j) => (
                <View key={j} style={styles.numberedRow}>
                  <View style={[styles.numBadge, { backgroundColor: numBg }]}>
                    <Text style={styles.numText}>{j + 1}</Text>
                  </View>
                  <AnnotatedText
                    style={[styles.numberedText, { color: textColor }]}
                    accentColor={accentColor}
                  >
                    {item}
                  </AnnotatedText>
                </View>
              ))}
            </View>
          );
        }

        if (block.type === 'stat') {
          return (
            <View key={i} style={[styles.statBox, { backgroundColor: statBg, borderColor: statBorder }]}>
              <Text style={[styles.statLabel, { color: accentColor }]}>{block.label}</Text>
              <AnnotatedText
                style={[styles.statValue, { color: textColor }]}
                accentColor={accentColor}
              >
                {block.value}
              </AnnotatedText>
            </View>
          );
        }

        return null;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },

  paragraph: { fontSize: 15, lineHeight: 25 },

  // Bullet list
  listBlock: { gap: 8 },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
  },
  bulletEmoji: { fontSize: 18, lineHeight: 24, flexShrink: 0 },
  bulletText:  { fontSize: 14, lineHeight: 22, flex: 1 },

  // Numbered list
  numberedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 6,
  },
  numBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  numText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  numberedText: { fontSize: 14, lineHeight: 22, flex: 1 },

  // Stat callout
  statBox: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  statLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6, marginBottom: 2 },
  statValue: { fontSize: 15, lineHeight: 23 },
});
