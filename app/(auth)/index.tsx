import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TouchableOpacity, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';

export default function RoleSelectionScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const isDark = useColorScheme() === 'dark';
  const [view, setView] = useState<'main' | 'school' | 'parent'>('main');

  const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bgColor }]}>
      <ScrollView contentContainerStyle={styles.inner}>
        <ThemedText style={styles.emoji}>🌱</ThemedText>
        <ThemedText type="title" style={[styles.appTitle, { color: heading }]}>WunderGrow</ThemedText>
        <ThemedText style={styles.subtitle}>Welcome! Who is playing today?</ThemedText>

        {view === 'main' && (
          <View style={styles.optionsContainer}>
            <TouchableOpacity 
              style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={() => setView('school')}
            >
              <ThemedText style={styles.cardEmoji}>🏫</ThemedText>
              <ThemedText style={[styles.cardTitle, { color: heading }]}>School</ThemedText>
              <ThemedText style={styles.cardDesc}>For teachers and students</ThemedText>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={() => setView('parent')}
            >
              <ThemedText style={styles.cardEmoji}>👨‍👩‍👧‍👦</ThemedText>
              <ThemedText style={[styles.cardTitle, { color: heading }]}>Parent</ThemedText>
              <ThemedText style={styles.cardDesc}>Manage your children's progress</ThemedText>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={() => router.push({ pathname: '/(auth)/login', params: { role: 'individual' } })}
            >
              <ThemedText style={styles.cardEmoji}>👤</ThemedText>
              <ThemedText style={[styles.cardTitle, { color: heading }]}>Individual</ThemedText>
              <ThemedText style={styles.cardDesc}>Play on your own</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {view === 'school' && (
          <View style={styles.optionsContainer}>
            <TouchableOpacity 
              style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={() => router.push({ pathname: '/(auth)/login', params: { role: 'teacher', source: 'school' } })}
            >
              <ThemedText style={styles.cardEmoji}>👩‍🏫</ThemedText>
              <ThemedText style={[styles.cardTitle, { color: heading }]}>Teacher</ThemedText>
              <ThemedText style={styles.cardDesc}>Manage your classes</ThemedText>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={() => router.push({ pathname: '/(auth)/student-login', params: { source: 'school' } })}
            >
              <ThemedText style={styles.cardEmoji}>🎒</ThemedText>
              <ThemedText style={[styles.cardTitle, { color: heading }]}>Student</ThemedText>
              <ThemedText style={styles.cardDesc}>Login to play and learn</ThemedText>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => setView('main')}
            >
              <ThemedText style={styles.backButtonText}>← Back to Selection</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {view === 'parent' && (
          <View style={styles.optionsContainer}>
            <TouchableOpacity 
              style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={() => router.push({ pathname: '/(auth)/login', params: { role: 'parent', source: 'parent' } })}
            >
              <ThemedText style={styles.cardEmoji}>👨‍👩‍👧‍👦</ThemedText>
              <ThemedText style={[styles.cardTitle, { color: heading }]}>Parent</ThemedText>
              <ThemedText style={styles.cardDesc}>Access parent dashboard</ThemedText>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={() => router.push({ pathname: '/(auth)/student-login', params: { source: 'parent' } })}
            >
              <ThemedText style={styles.cardEmoji}>👶</ThemedText>
              <ThemedText style={[styles.cardTitle, { color: heading }]}>Child</ThemedText>
              <ThemedText style={styles.cardDesc}>Login to play and learn</ThemedText>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => setView('main')}
            >
              <ThemedText style={styles.backButtonText}>← Back to Selection</ThemedText>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emoji: {
    fontSize: 48,
    lineHeight: 72,
    textAlign: 'center',
    marginBottom: 8,
  },
  appTitle: {
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    textAlign: 'center',
    color: WunderGrowColors.primary,
    marginBottom: 32,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 18,
  },
  optionsContainer: {
    gap: 16,
  },
  card: {
    borderWidth: 2,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: WunderGrowColors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardEmoji: {
    fontSize: 36,
    lineHeight: 48,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 20,
    fontFamily: 'Nunito_700Bold',
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 14,
    color: WunderGrowColors.primary,
    fontFamily: 'Nunito_400Regular',
    textAlign: 'center',
  },
  backButton: {
    marginTop: 16,
    padding: 12,
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    color: WunderGrowColors.primary,
    fontFamily: 'Nunito_700Bold',
  },
});
