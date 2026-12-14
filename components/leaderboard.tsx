import { Ionicons } from '@expo/vector-icons';
import {
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Pressable,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useUserData } from '@/hooks/use-user-data';
import { getLeaderboardData, getLeaderboardByModules, getContextualLeaderboardUids } from '@/services/firebase';
import { useRole } from '@/hooks/use-role';
import React, { useEffect, useState } from 'react';

interface LeaderboardUser {
  uid: string;
  farmName?: string;
  xp: number;
  level: number;
  modulesCompleted?: number;
  teacherId?: string;
  groupId?: string;
}

interface LeaderboardProps {
  visible: boolean;
  onClose: () => void;
}

type SortMode = 'xp' | 'modules';
type ScopeMode = 'global' | 'contextual';

export function Leaderboard({ visible, onClose }: LeaderboardProps) {
  const { userData } = useUserData();
  const { role } = useRole();
  const isDark = useColorScheme() === 'dark';
  const [entries, setEntries] = useState<LeaderboardUser[]>([]);

  const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('xp');
  const [scopeMode, setScopeMode] = useState<ScopeMode>('contextual');
  const [contextTitle, setContextTitle] = useState<string>('Global');
  const [contextFilter, setContextFilter] = useState<{ teacherId?: string, groupId?: string } | null>(null);
  const teacherId = userData?.teacherId;
  const groupId = userData?.groupId;

  useEffect(() => {
    if (visible && userData?.uid && role) {
      setLoading(true);
      getContextualLeaderboardUids(userData.uid, role, teacherId, groupId)
        .then(({ uids, title, filter }) => {
          setContextTitle(title);
          setContextFilter(filter || null);
          const initialScope = (title === 'Global' || role === 'individual') ? 'global' : 'contextual';
          setScopeMode(initialScope);
          loadLeaderboard(sortMode, initialScope, filter || null);
        })
        .catch((err) => {
          console.log('Context fetch failed:', err);
          setScopeMode('global');
          setContextTitle('Global');
          loadLeaderboard(sortMode, 'global', null);
        });
    } else if (visible) {
      loadLeaderboard(sortMode, 'global', null);
    }
  }, [visible, userData?.uid, role, sortMode, teacherId, groupId]);

  const loadLeaderboard = async (mode: SortMode, scope: ScopeMode, filter: { teacherId?: string, groupId?: string } | null) => {
    setLoading(true);
    setError(null);
    try {
      const data = mode === 'xp'
        ? await getLeaderboardData()
        : await getLeaderboardByModules();
      
      if (scope === 'contextual' && filter) {
        const filtered = data.filter((e: any) => {
          if (filter.groupId) return e.groupId === filter.groupId;
          if (filter.teacherId) return e.teacherId === filter.teacherId;
          return true;
        });
        console.log('[Leaderboard] contextual filtered entries:', filtered.length, 'from', data.length);
        setEntries(filtered);
      } else {
        console.log('[Leaderboard] global entries:', data.length);
        setEntries(data);
      }
    } catch (err: any) {
      console.log('Failed to load leaderboard:', err);
      if (err.message?.includes('Permission denied')) {
        setError('Please ask your instructor to enable "leaderboard" node read permissions in Firebase.');
      } else {
        setError('Failed to load leaderboard. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSortChange = (mode: SortMode) => {
    setSortMode(mode);
    loadLeaderboard(mode, scopeMode, contextFilter);
  };

  const handleScopeChange = (scope: ScopeMode) => {
    setScopeMode(scope);
    loadLeaderboard(sortMode, scope, contextFilter);
  };

  const currentUserRank = entries.findIndex((e) => e.uid === userData?.uid) + 1;
  const visibleEntries = entries; 
  const isUserVisible = currentUserRank > 0; // In a full list, they are always "visible" if they exist

  return (
    <Modal visible={visible} animationType="fade" transparent={true} onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={[styles.modalSheet, { backgroundColor: bgColor }]} onPress={() => {}}>
          <View style={[styles.header, { backgroundColor: cardBg, borderBottomColor: cardBorder }]}>
            <ThemedText style={[styles.title, { color: heading }]}>🏆 Leaderboard</ThemedText>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close-circle" size={32} color={WunderGrowColors.primary} />
            </TouchableOpacity>
          </View>

          {/* Sort Toggle */}
          <View style={[styles.toggleContainer, isDark && { backgroundColor: WunderGrowColors.borderDark }]}>
            <TouchableOpacity
              style={[styles.toggleButton, sortMode === 'xp' && styles.toggleButtonActive, sortMode === 'xp' && isDark && { backgroundColor: cardBg }]}
              onPress={() => handleSortChange('xp')}
            >
              <ThemedText style={[styles.toggleText, sortMode === 'xp' && styles.toggleTextActive]}>
                ⭐ XP
              </ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleButton, sortMode === 'modules' && styles.toggleButtonActive, sortMode === 'modules' && isDark && { backgroundColor: cardBg }]}
              onPress={() => handleSortChange('modules')}
            >
              <ThemedText style={[styles.toggleText, sortMode === 'modules' && styles.toggleTextActive]}>
                📚 Modules
              </ThemedText>
            </TouchableOpacity>
          </View>

          {/* Scope Toggle (Only show if not individual and not global-only context) */}
          {(role !== 'individual' && contextTitle !== 'Global') && (
            <View style={[styles.toggleContainer, isDark && { backgroundColor: WunderGrowColors.borderDark }, { marginTop: 4, marginBottom: 8 }]}>
              <TouchableOpacity
                style={[styles.toggleButton, scopeMode === 'contextual' && styles.toggleButtonActive, scopeMode === 'contextual' && isDark && { backgroundColor: cardBg }]}
                onPress={() => handleScopeChange('contextual')}
              >
                <ThemedText style={[styles.toggleText, scopeMode === 'contextual' && styles.toggleTextActive]}>
                  👥 {contextTitle}
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleButton, scopeMode === 'global' && styles.toggleButtonActive, scopeMode === 'global' && isDark && { backgroundColor: cardBg }]}
                onPress={() => handleScopeChange('global')}
              >
                <ThemedText style={[styles.toggleText, scopeMode === 'global' && styles.toggleTextActive]}>
                  🌍 Global
                </ThemedText>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.content}>
            {loading ? (
              <View style={styles.centered}>
                <ActivityIndicator size="large" color={WunderGrowColors.primary} />
              </View>
            ) : error ? (
              <View style={styles.centered}>
                <Ionicons name="alert-circle-outline" size={48} color={WunderGrowColors.incorrect} />
                <ThemedText style={styles.errorText}>{error}</ThemedText>
                <TouchableOpacity style={styles.retryButton} onPress={() => loadLeaderboard(sortMode, scopeMode, contextFilter)}>
                  <ThemedText style={styles.retryText}>Retry</ThemedText>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={true}
                bounces={true}
                nestedScrollEnabled
              >
                {visibleEntries.map((item, index) => {
                  const isCurrentUser = item.uid === userData?.uid;
                  const rank = index + 1;

                  return (
                    <View
                      key={item.uid}
                      style={[
                        styles.entry,
                        { backgroundColor: cardBg, borderColor: cardBorder },
                        isCurrentUser && styles.currentUserEntry,
                        isCurrentUser && isDark && { backgroundColor: WunderGrowColors.correctBgDark },
                        rank <= 3 && styles.topRankEntry,
                        isCurrentUser && rank <= 10 && styles.goldenEntry,
                        isCurrentUser && rank <= 10 && isDark && { backgroundColor: WunderGrowColors.accentBgDark },
                      ]}
                    >
                      <View style={styles.rankBadge}>
                        <ThemedText style={[styles.rankText, rank <= 3 && styles.topRankText]}>
                          {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank}
                        </ThemedText>
                      </View>
                      <View style={styles.info}>
                        <ThemedText style={[styles.farmName, { color: heading }, isCurrentUser && styles.currentUserText]}>
                          {item.farmName || 'New Farmer'}
                        </ThemedText>
                        <ThemedText style={styles.userLevel}>Level {item.level}</ThemedText>
                      </View>
                      <View style={styles.statContainer}>
                        {sortMode === 'xp' ? (
                          <ThemedText style={styles.statText}>{item.xp} XP</ThemedText>
                        ) : (
                          <ThemedText style={styles.statText}>
                            {item.modulesCompleted ?? 0} / 10
                          </ThemedText>
                        )}
                        {sortMode === 'modules' && (
                          <ThemedText style={styles.statSubText}>{item.xp} XP</ThemedText>
                        )}
                      </View>
                    </View>
                  );
                })}

                {userData && !isUserVisible && (
                  <>
                    {visibleEntries.length > 0 && (
                      <View style={styles.buffer}>
                        <ThemedText style={styles.bufferText}>•••</ThemedText>
                      </View>
                    )}
                    <View style={[styles.entry, styles.currentUserEntry, { backgroundColor: cardBg, borderColor: cardBorder }, isDark && { backgroundColor: WunderGrowColors.correctBgDark }]}>
                      <View style={styles.rankBadge}>
                        <ThemedText style={styles.rankText}>
                          {currentUserRank > 0 ? currentUserRank : '—'}
                        </ThemedText>
                      </View>
                      <View style={styles.info}>
                        <ThemedText style={[styles.farmName, { color: heading }, styles.currentUserText]}>
                          {userData.farmName} (You)
                        </ThemedText>
                        <ThemedText style={styles.userLevel}>Level {userData.level}</ThemedText>
                      </View>
                      <View style={styles.statContainer}>
                        {sortMode === 'xp' ? (
                          <ThemedText style={styles.statText}>{userData.xp} XP</ThemedText>
                        ) : (
                          <>
                            <ThemedText style={styles.statText}>
                              {userData.modulesCompleted ?? 0} / 10
                            </ThemedText>
                            <ThemedText style={styles.statSubText}>{userData.xp} XP</ThemedText>
                          </>
                        )}
                      </View>
                    </View>
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalSheet: {
    width: '100%',
    height: '80%',
    backgroundColor: WunderGrowColors.pastelBg,
    borderRadius: 28,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    minHeight: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1.5,
    borderBottomColor: WunderGrowColors.cardBorder,
    backgroundColor: WunderGrowColors.cardBg,
  },
  title: {
    color: WunderGrowColors.primaryDark,
    fontSize: 22,
    fontFamily: 'Nunito_800ExtraBold',
  },
  closeButton: {
    padding: 2,
  },
  toggleContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    backgroundColor: WunderGrowColors.pastelLight,
    borderRadius: 16,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 14,
  },
  toggleButtonActive: {
    backgroundColor: WunderGrowColors.cardBg,
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  toggleText: {
    fontSize: 14,
    fontFamily: 'Nunito_700Bold',
    color: WunderGrowColors.primary,
  },
  toggleTextActive: {
    color: WunderGrowColors.primaryDark,
  },
  centered: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  scroll: {
    padding: 16,
    paddingBottom: 24,
  },
  scrollView: {
    flex: 1,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    marginBottom: 8,
    backgroundColor: WunderGrowColors.cardBg,
    borderWidth: 1,
    borderColor: WunderGrowColors.cardBorder,
  },
  topRankEntry: {
    borderColor: WunderGrowColors.accent,
    shadowColor: WunderGrowColors.accent,
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  goldenEntry: {
    backgroundColor: WunderGrowColors.accentSoft,
    borderColor: WunderGrowColors.accent,
    borderWidth: 1.5,
  },
  currentUserEntry: {
    backgroundColor: WunderGrowColors.pastelLight,
    borderColor: WunderGrowColors.primary,
    borderWidth: 2,
  },
  rankBadge: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 18,
    fontFamily: 'Nunito_800ExtraBold',
    color: WunderGrowColors.primary,
  },
  topRankText: {
    fontSize: 24,
  },
  info: { flex: 1, marginLeft: 12 },
  farmName: {
    fontSize: 16,
    fontFamily: 'Nunito_700Bold',
    color: WunderGrowColors.primaryDark,
  },
  currentUserText: {
    color: WunderGrowColors.primaryDeep,
  },
  userLevel: {
    fontSize: 12,
    color: WunderGrowColors.primary,
    marginTop: 2,
    fontFamily: 'Nunito_600SemiBold',
  },
  statContainer: {
    alignItems: 'flex-end',
  },
  statText: {
    fontSize: 16,
    fontFamily: 'Nunito_800ExtraBold',
    color: WunderGrowColors.primary,
  },
  statSubText: {
    fontSize: 11,
    fontFamily: 'Nunito_600SemiBold',
    color: WunderGrowColors.primary,
    marginTop: 2,
  },
  buffer: {
    alignItems: 'center',
    marginVertical: 12,
  },
  bufferText: {
    fontSize: 20,
    color: WunderGrowColors.locked,
    letterSpacing: 4,
  },
  errorText: {
    fontSize: 14,
    color: WunderGrowColors.primaryDark,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 24,
    backgroundColor: WunderGrowColors.primary,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryText: {
    color: '#FFF',
    fontFamily: 'Nunito_700Bold',
  },
});
