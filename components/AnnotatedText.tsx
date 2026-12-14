import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type TextStyle,
} from 'react-native';

import { DEFINITIONS, type Definition } from '@/constants/definitions';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface Props {
  children: string;
  style?: TextStyle | TextStyle[];
  accentColor: string;
}

// Split `text` into alternating [plain, matched-term, plain, ...] segments.
// Longer terms are sorted first so "Tenebrio molitor" wins over "Tenebrio".
function segmentize(text: string): Array<{ text: string; def: Definition | null }> {
  const terms = DEFINITIONS.map(d => d.term);
  const escaped = terms
    .slice()
    .sort((a, b) => b.length - a.length)
    .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  const pattern = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(pattern);

  return parts.map(part => {
    const def = DEFINITIONS.find(d => d.term.toLowerCase() === part.toLowerCase()) ?? null;
    return { text: part, def };
  });
}

export function AnnotatedText({ children, style, accentColor }: Props) {
  const dark = useColorScheme() === 'dark';
  const [active, setActive] = useState<Definition | null>(null);

  const segments = segmentize(children);

  const sheetBg = dark ? '#1e1e1e' : '#fff';
  const overlayBg = dark ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.45)';
  const termColor = dark ? '#f0f0f0' : '#111';
  const defColor = dark ? '#ccc' : '#444';
  const borderColor = dark ? '#333' : '#eee';
  const btnBg = accentColor;

  return (
    <>
      {/* ── Body text with tappable terms ─────────────────── */}
      <Text style={style}>
        {segments.map((seg, i) =>
          seg.def ? (
            <Text
              key={i}
              style={[
                styles.highlight,
                {
                  color: accentColor,
                  textDecorationColor: accentColor,
                },
              ]}
              onPress={() => setActive(seg.def)}
            >
              {seg.text}
            </Text>
          ) : (
            <Text key={i}>{seg.text}</Text>
          )
        )}
      </Text>

      {/* ── Definition bottom sheet ────────────────────────── */}
      <Modal
        visible={active !== null}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setActive(null)}
      >
        <Pressable style={[styles.overlay, { backgroundColor: overlayBg }]} onPress={() => setActive(null)}>
          {/* Stop tap-through on the sheet itself */}
          <Pressable style={[styles.sheet, { backgroundColor: sheetBg }]}>
            {/* Handle bar */}
            <View style={[styles.handle, { backgroundColor: dark ? '#555' : '#ddd' }]} />

            {/* Term pill */}
            <View style={[styles.termPill, { backgroundColor: accentColor + '20', borderColor: accentColor + '50' }]}>
              <Text style={[styles.termPillText, { color: accentColor }]}>
                {active?.term}
              </Text>
            </View>

            {/* Definition */}
            <Text style={[styles.defText, { color: defColor }]}>{active?.definition}</Text>

            {/* Dismiss */}
            <TouchableOpacity
              style={[styles.dismissBtn, { backgroundColor: btnBg }]}
              onPress={() => setActive(null)}
              activeOpacity={0.8}
            >
              <Text style={styles.dismissBtnText}>Got it</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  // Tappable term inside body text
  highlight: {
    fontWeight: '700',
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
  },

  // Modal overlay
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },

  // Bottom sheet
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 16,
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: 4,
  },

  // Term display
  termPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  termPillText: {
    fontSize: 15,
    fontWeight: '700',
    fontStyle: 'italic',
  },

  // Definition body
  defText: {
    fontSize: 16,
    lineHeight: 26,
  },

  // Dismiss button
  dismissBtn: {
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  dismissBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
