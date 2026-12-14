import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';
import type { QuizQuestion as QuizQuestionType } from '@/types';

const LABELS = ['A', 'B', 'C', 'D'];

interface Props {
  question: QuizQuestionType;
  questionNumber: number;
  totalQuestions: number;
  selectedIndex: number | null;
  answered: boolean;
  onSelect: (index: number) => void;
  accentColor?: string;
  eliminatedIndices?: number[];
}

export function QuizQuestion({
  question,
  questionNumber,
  totalQuestions,
  selectedIndex,
  answered,
  onSelect,
  accentColor = WunderGrowColors.primary,
  eliminatedIndices = [],
}: Props) {
  const { t } = useTranslation();
  const dark = useColorScheme() === 'dark';
  const isCorrect = selectedIndex === question.correct_index;

  const cardBg          = dark ? '#1e1e1e' : '#F9F9F9';
  const cardBorder      = dark ? '#2e2e2e' : '#EBEBEB';
  const counterColor    = dark ? '#777'    : '#999';
  const questionColor   = dark ? '#e8e8e8' : WunderGrowColors.primaryDark;
  const defaultBorder   = dark ? '#3a3a3a' : '#e0e0e0';
  const defaultLabelBg  = dark ? '#333'    : '#e0e0e0';
  const defaultLabelClr = dark ? '#aaa'    : '#666';
  const defaultTextClr  = dark ? '#ddd'    : undefined;

  return (
    <>
      {/* Question card */}
      <View style={[styles.questionCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
        <ThemedText style={[styles.counter, { color: counterColor }]}>
          {t('quiz_question_counter', { n: questionNumber, total: totalQuestions })}
        </ThemedText>
        <ThemedText type="subtitle" style={[styles.questionText, { color: questionColor }]}>
          {question.question}
        </ThemedText>
      </View>

      {/* Answer options */}
      <View style={styles.optionsContainer}>
        {question.options.map((option, index) => {
          const optIsCorrect  = index === question.correct_index;
          const optIsSelected = index === selectedIndex;
          const isEliminated  = eliminatedIndices.includes(index);

          // Eliminated options — greyed out, strikethrough
          if (isEliminated) {
            return (
              <View
                key={index}
                style={[
                  styles.option,
                  { borderColor: dark ? '#2a2a2a' : '#e8e8e8', backgroundColor: dark ? '#181818' : '#f5f5f5', opacity: 0.5 },
                ]}
              >
                <View style={[styles.optionLabel, { backgroundColor: dark ? '#2a2a2a' : '#e0e0e0' }]}>
                  <ThemedText style={[styles.optionLabelText, { color: dark ? '#555' : '#bbb', textDecorationLine: 'line-through' }]}>
                    {LABELS[index]}
                  </ThemedText>
                </View>
                <ThemedText style={[styles.optionText, { color: dark ? '#555' : '#bbb', textDecorationLine: 'line-through' }]}>
                  {option}
                </ThemedText>
              </View>
            );
          }

          let borderColor = defaultBorder;
          let bgColor     = 'transparent';
          let labelBg     = defaultLabelBg;
          let labelColor  = defaultLabelClr;
          let textColor: string | undefined = defaultTextClr;

          if (answered) {
            if (optIsCorrect) {
              borderColor = WunderGrowColors.correct;
              bgColor     = dark ? WunderGrowColors.correctBgDark : WunderGrowColors.correctSoft;
              labelBg     = WunderGrowColors.correct;
              labelColor  = '#fff';
              textColor   = WunderGrowColors.correct;
            } else if (optIsSelected && !optIsCorrect) {
              borderColor = WunderGrowColors.incorrect;
              bgColor     = dark ? WunderGrowColors.redBgDark : WunderGrowColors.incorrectSoft;
              labelBg     = WunderGrowColors.incorrect;
              labelColor  = '#fff';
              textColor   = WunderGrowColors.incorrect;
            }
          } else if (optIsSelected) {
            borderColor = accentColor;
            bgColor     = dark ? accentColor + '25' : accentColor + '12';
            labelBg     = accentColor;
            labelColor  = '#fff';
            textColor   = undefined;
          }

          return (
            <TouchableOpacity
              key={index}
              style={[styles.option, { borderColor, backgroundColor: bgColor }]}
              onPress={() => !answered && onSelect(index)}
              disabled={answered}
              activeOpacity={0.75}
            >
              <View style={[styles.optionLabel, { backgroundColor: labelBg }]}>
                <ThemedText style={[styles.optionLabelText, { color: labelColor }]}>
                  {LABELS[index]}
                </ThemedText>
              </View>
              <ThemedText style={[styles.optionText, textColor ? { color: textColor } : {}]}>
                {option}
              </ThemedText>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Feedback banner */}
      {answered && (
        <View
          style={[
            styles.feedbackBanner,
            { backgroundColor: isCorrect
                ? (dark ? WunderGrowColors.correctBgDark : WunderGrowColors.correctSoft)
                : (dark ? WunderGrowColors.redBgDark : WunderGrowColors.incorrectSoft) },
          ]}
        >
          <ThemedText
            style={[
              styles.feedbackText,
              { color: isCorrect ? WunderGrowColors.correct : WunderGrowColors.incorrect },
            ]}
          >
            {isCorrect
              ? `✓  ${t('quiz_correct')}`
              : `✗  ${t('quiz_incorrect', { answer: question.options[question.correct_index] })}`}
          </ThemedText>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  questionCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
  },
  counter: {
    textAlign: 'center',
    fontSize: 13,
    marginBottom: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  questionText: {
    lineHeight: 28,
    textAlign: 'center',
  },
  optionsContainer: { gap: 10, marginBottom: 16 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  optionLabel: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionLabelText: { fontSize: 14, fontWeight: '700' },
  optionText: { fontSize: 15, flex: 1, lineHeight: 20 },
  feedbackBanner: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  feedbackText: { fontSize: 15, fontWeight: '600', lineHeight: 22 },
});
