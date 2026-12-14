import { useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WunderGrowColors } from '@/constants/theme';
import type { DragDropContent } from '@/types';

interface DragDropProps {
  content: DragDropContent;
  onComplete: () => void;
  onBack: () => void;
}

// simplified tap-to-place implementation (select an item, then tap a target)
export function DragDrop({ content, onComplete, onBack }: DragDropProps) {
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [placements, setPlacements] = useState<Record<string, string>>({}); // targetId -> itemId
  const [feedback, setFeedback] = useState<Record<string, 'correct' | 'incorrect'>>({});
  const [completed, setCompleted] = useState(false);

  const placedItemIds = new Set(Object.values(placements));

  const handleItemPress = (itemId: string) => {
    if (completed || placedItemIds.has(itemId)) return;
    setSelectedItem(itemId === selectedItem ? null : itemId);
  };

  const handleTargetPress = (targetId: string) => {
    if (completed || !selectedItem) return;
    // remove item from any previous target
    const newPlacements = { ...placements };
    for (const [tid, iid] of Object.entries(newPlacements)) {
      if (iid === selectedItem) delete newPlacements[tid];
    }
    newPlacements[targetId] = selectedItem;
    setPlacements(newPlacements);
    setSelectedItem(null);
  };

  const handleCheck = () => {
    const newFeedback: Record<string, 'correct' | 'incorrect'> = {};
    let allCorrect = true;
    for (const target of content.targets) {
      const placedItem = placements[target.id];
      if (placedItem && content.correctMapping[placedItem] === target.id) {
        newFeedback[target.id] = 'correct';
      } else {
        newFeedback[target.id] = 'incorrect';
        allCorrect = false;
      }
    }
    setFeedback(newFeedback);
    if (allCorrect) setCompleted(true);
  };

  const itemById = Object.fromEntries(content.items.map((i) => [i.id, i]));

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle" style={styles.instruction}>{content.instruction}</ThemedText>

      <ThemedText style={styles.sectionLabel}>Items</ThemedText>
      <ThemedView style={styles.itemsRow}>
        {content.items.map((item) => {
          const isPlaced = placedItemIds.has(item.id);
          const isSelected = selectedItem === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.item,
                isSelected && styles.itemSelected,
                isPlaced && styles.itemPlaced,
              ]}
              onPress={() => handleItemPress(item.id)}
              disabled={isPlaced}
            >
              <ThemedText style={[styles.itemText, isPlaced && { color: '#999' }]}>
                {item.text}
              </ThemedText>
            </TouchableOpacity>
          );
        })}
      </ThemedView>

      <ThemedText style={styles.sectionLabel}>Drop Zones</ThemedText>
      {content.targets.map((target) => {
        const placedItemId = placements[target.id];
        const fb = feedback[target.id];
        return (
          <TouchableOpacity
            key={target.id}
            style={[
              styles.target,
              fb === 'correct' && styles.targetCorrect,
              fb === 'incorrect' && styles.targetIncorrect,
            ]}
            onPress={() => handleTargetPress(target.id)}
          >
            <ThemedText style={styles.targetLabel}>{target.label}</ThemedText>
            {placedItemId && (
              <ThemedText style={styles.targetItem}>{itemById[placedItemId]?.text}</ThemedText>
            )}
          </TouchableOpacity>
        );
      })}

      <ThemedView style={styles.buttonRow}>
        {!completed ? (
          <TouchableOpacity
            style={[styles.button, Object.keys(placements).length < content.targets.length && styles.buttonDisabled]}
            onPress={handleCheck}
            disabled={Object.keys(placements).length < content.targets.length}
          >
            <ThemedText style={styles.buttonText}>Check</ThemedText>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.button} onPress={onComplete}>
            <ThemedText style={styles.buttonText}>Continue</ThemedText>
          </TouchableOpacity>
        )}
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    paddingTop: 16,
  },
  instruction: {
    color: WunderGrowColors.primaryDark,
    marginBottom: 20,
  },
  sectionLabel: {
    fontWeight: '600',
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    marginTop: 8,
  },
  itemsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  item: {
    backgroundColor: WunderGrowColors.accent,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  itemSelected: {
    borderColor: WunderGrowColors.primary,
  },
  itemPlaced: {
    backgroundColor: '#e0e0e0',
  },
  itemText: {
    fontWeight: '600',
    fontSize: 14,
    color: '#333',
  },
  target: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderColor: '#ccc',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    minHeight: 50,
  },
  targetCorrect: {
    borderColor: WunderGrowColors.correct,
    backgroundColor: WunderGrowColors.correctSoft,
  },
  targetIncorrect: {
    borderColor: WunderGrowColors.incorrect,
    backgroundColor: WunderGrowColors.incorrectSoft,
  },
  targetLabel: {
    fontWeight: '600',
    color: '#666',
  },
  targetItem: {
    fontWeight: '600',
    color: WunderGrowColors.primaryDark,
  },
  buttonRow: {
    marginTop: 'auto',
    paddingTop: 16,
  },
  button: {
    backgroundColor: WunderGrowColors.primary,
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: WunderGrowColors.white,
    fontSize: 18,
    fontWeight: '600',
  },
});
