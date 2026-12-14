import { useRef, useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSoundEnabled } from '@/hooks/use-sound-enabled';
import { useTranslation } from '@/hooks/use-translation';
import type { QuizQuestion as QuizQuestionType } from '@/types';

import { QuizQuestion } from './QuizQuestion';
import { QuizResults } from './QuizResults';

interface Props {
  questions: QuizQuestionType[];
  onQuizComplete: (score: number, total: number, isPerfect: boolean) => void;
  onBack: () => void;
  quizTitle?: string;
  accentColor?: string;
  headerImage?: ImageSourcePropType | null;
}

export function Quiz({
  questions,
  onQuizComplete,
  onBack,
  quizTitle,
  accentColor = WunderGrowColors.primary,
  headerImage,
}: Props) {
  const { t } = useTranslation();
  const soundEnabled = useSoundEnabled();
  const dark = useColorScheme() === 'dark';
  const router = useRouter();

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // Review / retake / elimination state
  const [needsReview, setNeedsReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [eliminatedMap, setEliminatedMap] = useState<Record<number, number[]>>({});

  const scoreRef = useRef(0);

  const question = questions[currentQuestion];
  const isLastQuestion = currentQuestion === questions.length - 1;

  const resetQuestion = (index: number) => {
    setCurrentQuestion(index);
    setSelectedIndex(null);
    setAnswered(false);
    setNeedsReview(false);
    setHasReviewed(false);
  };

  const handleSubmit = () => {
    if (selectedIndex === null && !answered) return;

    if (!answered) {
      const isCorrect = selectedIndex === question.correct_index;
      if (isCorrect) {
        scoreRef.current += 1;
        if (soundEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        if (soundEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setNeedsReview(true);
      }
      setAnswered(true);
    } else {
      if (needsReview) {
        if (!hasReviewed) {
          // Navigate to the relevant lesson page for review
          const q = question as QuizQuestionType & { reviewLevelId?: string; reviewPageIndex?: number };
          if (q.reviewLevelId) {
            router.push({
              pathname: '/lesson',
              params: {
                levelId: q.reviewLevelId,
                initialPage: (q.reviewPageIndex ?? 0).toString(),
              },
            });
          }
          setHasReviewed(true);
        } else {
          // Retake — add the wrong answer to the eliminated map then reset
          if (selectedIndex !== null) {
            setEliminatedMap(prev => ({
              ...prev,
              [currentQuestion]: [...(prev[currentQuestion] || []), selectedIndex],
            }));
          }
          setAnswered(false);
          setNeedsReview(false);
          setHasReviewed(false);
          setSelectedIndex(null);
        }
      } else {
        if (isLastQuestion) {
          const finalScore = scoreRef.current;
          onQuizComplete(finalScore, questions.length, finalScore === questions.length);
          setShowResults(true);
        } else {
          resetQuestion(currentQuestion + 1);
        }
      }
    }
  };

  const screenBg   = dark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const dotInactive = dark ? WunderGrowColors.borderDark : '#e0e0e0';
  const progressBg = dark ? accentColor + '25' : accentColor + '15';

  if (showResults) {
    return (
      <QuizResults
        score={scoreRef.current}
        total={questions.length}
        accentColor={accentColor}
        onBack={onBack}
      />
    );
  }

  const submitLabel = !answered
    ? t('btn_submit')
    : needsReview
      ? hasReviewed ? 'Retake Question' : 'Review Module'
      : isLastQuestion
        ? t('btn_see_results')
        : t('btn_next_question');

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>

      {/* ── Coloured header strip ───────────────────────── */}
      <View style={[styles.header, { backgroundColor: accentColor }]}>
        <TouchableOpacity onPress={onBack} hitSlop={8}>
          <Text style={styles.headerBack}>← Back</Text>
        </TouchableOpacity>

        {quizTitle && (
          <Text style={styles.headerTitle} numberOfLines={1}>{quizTitle}</Text>
        )}

        {headerImage ? (
          <View style={[styles.headerThumb, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
            <Image source={headerImage} style={styles.headerThumbImg} resizeMode="contain" />
          </View>
        ) : (
          <View style={styles.headerRight} />
        )}
      </View>

      {/* ── Progress step dots ─────────────────────────── */}
      <View style={[styles.progressBar, { backgroundColor: progressBg }]}>
        {questions.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: dotInactive },
              i < currentQuestion && { backgroundColor: accentColor, opacity: 0.45, width: 10, borderRadius: 5 },
              i === currentQuestion && { backgroundColor: accentColor, width: 24, borderRadius: 5 },
            ]}
          />
        ))}
      </View>

      {/* ── Scrollable question area ───────────────────── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <QuizQuestion
          question={question}
          questionNumber={currentQuestion + 1}
          totalQuestions={questions.length}
          selectedIndex={selectedIndex}
          answered={answered}
          onSelect={setSelectedIndex}
          accentColor={accentColor}
          eliminatedIndices={eliminatedMap[currentQuestion]}
        />

        <TouchableOpacity
          style={[
            styles.submitButton,
            { backgroundColor: needsReview && answered ? WunderGrowColors.primaryDark : accentColor },
            (selectedIndex === null && !answered) && styles.submitDisabled,
          ]}
          onPress={handleSubmit}
          disabled={selectedIndex === null && !answered}
          activeOpacity={0.8}
        >
          <Text style={styles.submitText}>{submitLabel}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingBottom: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  headerBack:  { color: '#fff', fontSize: 15, fontWeight: '600' },
  headerTitle: { flex: 1, color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  headerRight: { width: 44 },

  headerThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerThumbImg: { width: '100%', height: '100%' },

  progressBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },

  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },

  submitButton: {
    height: 54,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  submitDisabled: { opacity: 0.45 },
  submitText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
