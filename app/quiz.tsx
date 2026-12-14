import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { CoinRewardModal } from '@/components/coin-reward-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Quiz } from '@/components/quiz/Quiz';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';
import type { QuizContent } from '@/types';

export default function QuizScreen() {
  const { levelId, contentJson, coins: coinsParam } = useLocalSearchParams<{
    levelId: string;
    contentJson: string;
    coins: string;
  }>();
  const router = useRouter();
  const { t } = useTranslation();
  const { addXP, addCoins, markLevelComplete, recordPerfectQuiz, completeQuiz } = useUserData();
  const [showCoinModal, setShowCoinModal] = useState(false);

  const coinValue = Number(coinsParam) || 0;

  let content: QuizContent;
  try {
    content = JSON.parse(contentJson);
  } catch {
    return (
      <ThemedView style={{ flex: 1, padding: 24, paddingTop: 16 }}>
        <ThemedText>{t('quiz_error')}</ThemedText>
      </ThemedView>
    );
  }

  const handleQuizComplete = async (score: number, total: number, isPerfect: boolean) => {
    const earnedXP = Math.round((score / total) * 100);
    await completeQuiz(levelId, earnedXP, isPerfect);
    if (coinValue > 0) {
      await addCoins(coinValue, levelId);
      setShowCoinModal(true);
    } else {
      router.back();
    }
  };

  const handleCoinDismiss = () => {
    setShowCoinModal(false);
    router.back();
  };

  return (
    <>
      <Quiz
        questions={content.questions}
        onQuizComplete={handleQuizComplete}
        onBack={router.back}
      />
      <CoinRewardModal visible={showCoinModal} coins={coinValue} onDismiss={handleCoinDismiss} />
    </>
  );
}
