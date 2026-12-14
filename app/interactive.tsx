import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { CoinRewardModal } from '@/components/coin-reward-modal';
import { DragDrop } from '@/components/interactive/DragDrop';
import { Matching } from '@/components/interactive/Matching';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';
import type { DragDropContent, MatchingContent } from '@/types';

export default function InteractiveScreen() {
  const { levelId, contentJson, coins: coinsParam, interactiveType } = useLocalSearchParams<{
    levelId: string;
    contentJson: string;
    coins: string;
    interactiveType: string;
  }>();
  const router = useRouter();
  const { t } = useTranslation();
  const { addCoins, markLevelComplete } = useUserData();
  const [showCoinModal, setShowCoinModal] = useState(false);

  const coinValue = Number(coinsParam) || 0;

  let content: DragDropContent | MatchingContent;
  try {
    content = JSON.parse(contentJson);
  } catch {
    return (
      <ThemedView style={{ flex: 1, padding: 24, paddingTop: 16 }}>
        <ThemedText>Failed to load activity.</ThemedText>
      </ThemedView>
    );
  }

  const handleComplete = async () => {
    await markLevelComplete(levelId);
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
      {interactiveType === 'drag_drop' ? (
        <DragDrop
          content={content as DragDropContent}
          onComplete={handleComplete}
          onBack={router.back}
        />
      ) : (
        <Matching
          content={content as MatchingContent}
          onComplete={handleComplete}
          onBack={router.back}
        />
      )}
      <CoinRewardModal visible={showCoinModal} coins={coinValue} onDismiss={handleCoinDismiss} />
    </>
  );
}
