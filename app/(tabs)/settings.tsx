import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useLanguageContext } from '@/contexts/language-context';
import { useThemeContext } from '@/contexts/theme-context';
import { useAuth } from '@/hooks/use-auth';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';
import { useRole } from '@/hooks/use-role';
import { XPBar } from '@/components/xp-bar';
import { loadUserPreferences, saveUserPreferences } from '@/services/firebase';
import { cleanText } from '@/utils/profanity-filter';

// ─── Constants ────────────────────────────────────────────────────────────────
const STORAGE_KEYS = {
  notifications: '@wundergrow/notifications',
  sound: '@wundergrow/sound',
  language: '@wundergrow/language',
};

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'pt', label: 'Português', flag: '🇧🇷' },
  { code: 'zh', label: '中文', flag: '🇨🇳' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getInitials(email: string | null | undefined): string {
  if (!email) return '?';
  return email.charAt(0).toUpperCase();
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function SectionHeader({ label }: { label: string }) {
  return <ThemedText style={styles.sectionHeader}>{label}</ThemedText>;
}

function SettingsRow({
  icon,
  label,
  sublabel,
  right,
  onPress,
  danger,
  showChevron = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  sublabel?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  danger?: boolean;
  showChevron?: boolean;
}) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const iconColor = danger ? WunderGrowColors.incorrect : WunderGrowColors.primary;
  const labelColor = danger ? WunderGrowColors.incorrect : isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={onPress ? 0.55 : 1}
      disabled={!onPress}>
      <View style={[styles.rowIconWrap, { backgroundColor: iconColor + '1A' }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.rowCenter}>
        <ThemedText style={[styles.rowLabel, { color: labelColor }]}>{label}</ThemedText>
        {sublabel ? <ThemedText style={styles.rowSublabel}>{sublabel}</ThemedText> : null}
      </View>
      <View style={styles.rowRight}>
        {right}
        {showChevron && <Ionicons name="chevron-forward" size={18} color={WunderGrowColors.locked} />}
      </View>
    </TouchableOpacity>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function SettingsScreen() {
  const { user, signOut, sendPasswordReset } = useAuth();
  const { userData, loading: userLoading, XP_PER_LEVEL, setFarmName: saveFarmName } = useUserData();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { darkModeOverride, setDarkModeOverride } = useThemeContext();
  const { languageCode, setLanguage: setLanguageCode } = useLanguageContext();
  const { t } = useTranslation();
  const { role } = useRole();
  const isAdmin = role === 'teacher' || role === 'parent';

  const language = LANGUAGES.find((l) => l.code === languageCode) ?? LANGUAGES[0];

  const [notifications, setNotifications] = useState(true);
  const [sound, setSound] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [farmName, setFarmName] = useState('');
  const [isEditingFarmName, setIsEditingFarmName] = useState(false);

  // Ref to prevent the useEffect from overwriting farmName while a save is in progress.
  // On web, onBlur fires before onPress, which would reset isEditingFarmName → false and
  // trigger the useEffect to restore the old value before handleSaveFarmName could run.
  const isSavingRef = useRef(false);

  // Sync internal farmName state when userData changes
  useEffect(() => {
    if (userData?.farmName && !isEditingFarmName && !isSavingRef.current) {
      setFarmName(userData.farmName);
    }
  }, [userData?.farmName, isEditingFarmName]);

  // ── Load saved preferences ──
  useEffect(() => {
    (async () => {
      try {
        // Try Firebase first (cross-device persistence)
        if (user?.uid) {
          const remote = await loadUserPreferences(user.uid);
          if (remote) {
            setNotifications(remote.notifications);
            setSound(remote.sound);
            setLanguageCode(remote.language);
            if (remote.darkMode !== undefined) await setDarkModeOverride(remote.darkMode);
            // Cache locally so next cold-start is instant
            await Promise.all([
              AsyncStorage.setItem(STORAGE_KEYS.notifications, String(remote.notifications)),
              AsyncStorage.setItem(STORAGE_KEYS.sound, String(remote.sound)),
              AsyncStorage.setItem(STORAGE_KEYS.language, remote.language),
            ]);
            return;
          }
        }
        // Fall back to local cache (darkMode handled by ThemeContext on mount)
        const [savedNotifs, savedSound, savedLang] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.notifications),
          AsyncStorage.getItem(STORAGE_KEYS.sound),
          AsyncStorage.getItem(STORAGE_KEYS.language),
        ]);
        if (savedNotifs !== null) setNotifications(savedNotifs === 'true');
        if (savedSound !== null) setSound(savedSound === 'true');
        if (savedLang) setLanguageCode(savedLang);
      } catch (_) {
        // Defaults are fine
      }
    })();
  }, [user]);

  // ── Preference helpers ──
  const persistPreferences = async (patch: Partial<{ notifications: boolean; sound: boolean; language: string; darkMode: boolean }>) => {
    const merged = {
      notifications,
      sound,
      language: languageCode,
      darkMode: darkModeOverride ?? isDark,
      ...patch,
    };
    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.notifications, String(merged.notifications)),
      AsyncStorage.setItem(STORAGE_KEYS.sound, String(merged.sound)),
      AsyncStorage.setItem(STORAGE_KEYS.language, merged.language),
      ...(user?.uid ? [saveUserPreferences(user.uid, merged)] : []),
    ]);
  };

  // ── Preference handlers ──
  const toggleNotifications = async (value: boolean) => {
    setNotifications(value);
    await persistPreferences({ notifications: value });
    if (value) {
      Alert.alert(
        t('settings_notif_permission_title'),
        t('settings_notif_permission_msg'),
        [
          { text: t('settings_logout_cancel'), style: 'cancel' },
          { text: t('settings_open_settings'), onPress: () => Linking.openSettings() },
        ]
      );
    }
  };

  const toggleSound = async (value: boolean) => {
    setSound(value);
    await persistPreferences({ sound: value });
    if (value) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleSelectLanguage = () => setShowLangPicker(true);

  const pickLanguage = async (lang: (typeof LANGUAGES)[0]) => {
    setLanguageCode(lang.code);
    await persistPreferences({ language: lang.code });
  };

  const toggleDarkMode = async (value: boolean) => {
    await setDarkModeOverride(value);
    await persistPreferences({ darkMode: value });
  };

  const handleFarmNameChange = (text: string) => {
    const cleaned = cleanText(text);
    setFarmName(cleaned);
  };

  const handleSaveFarmName = async () => {
    // Capture the value immediately before any state changes can reset it.
    const nameToSave = farmName;
    isSavingRef.current = true;
    setIsEditingFarmName(false);
    try {
      await saveFarmName(nameToSave);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      isSavingRef.current = false;
    }
  };

  // ── Account handlers ──
  const handleChangePassword = async () => {
    if (!user?.email) return;
    try {
      await sendPasswordReset(user.email);
      Alert.alert(t('settings_email_sent_title'), t('settings_email_sent_msg', { email: user.email }));
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Could not send reset email.');
    }
  };

  const doLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Failed to log out.');
    } finally {
      setLoggingOut(false);
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      if (window.confirm(t('settings_logout_confirm'))) doLogout();
    } else {
      Alert.alert(t('settings_logout_title'), t('settings_logout_confirm'), [
        { text: t('settings_logout_cancel'), style: 'cancel' },
        { text: t('settings_logout'), style: 'destructive', onPress: doLogout },
      ]);
    }
  };

  // ── Layout values ──
  const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const dividerColor = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const initials = getInitials(user?.email);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: bgColor }]}>
      <ScrollView
        style={{ backgroundColor: bgColor }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>

        {/* ── Page title ── */}
        <ThemedText style={styles.pageTitle}>⚙️ {t('settings_title')}</ThemedText>

        {/* ── Profile card ── */}
        <View style={[styles.profileCard, { backgroundColor: cardBg, borderColor: dividerColor }]}>
          <View style={styles.avatar}>
            <ThemedText style={styles.avatarText}>{initials}</ThemedText>
          </View>
          <View style={styles.profileInfo}>
            <ThemedText style={styles.profileName}>
              {user?.displayName ?? 'Farmer'}
            </ThemedText>
            <ThemedText style={styles.profileEmail}>
              {user?.email ?? 'Not signed in'}
            </ThemedText>
            <View style={styles.levelBadge}>
              <Ionicons name="leaf" size={12} color={WunderGrowColors.primary} />
              <ThemedText style={styles.levelBadgeText}>
                Level {userData?.level || 1} Farmer
              </ThemedText>
            </View>
          </View>
        </View>

        {/* ── XP bar ── */}
        {!isAdmin && (
          <View style={[styles.xpCard, { backgroundColor: cardBg, borderColor: dividerColor }]}>
            <XPBar
              currentXP={userData?.xp || 0}
              xpPerLevel={XP_PER_LEVEL}
            />
          </View>
        )}

        {/* ── Farm Name ── */}
        {!isAdmin && (
          <>
            <SectionHeader label="FARM SETTINGS" />
            <View style={[styles.card, { backgroundColor: cardBg, borderColor: dividerColor, padding: 16 }]}>
              <ThemedText style={styles.inputLabel}>Farm Name</ThemedText>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.textInput, { color: isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark, borderColor: dividerColor }]}
                  value={farmName}
                  onChangeText={handleFarmNameChange}
                  onFocus={() => setIsEditingFarmName(true)}
                  onBlur={() => {
                    // Intentionally empty on web: the browser fires onBlur before onPress,
                    // which would reset isEditingFarmName → false and trigger the useEffect
                    // to restore the old userData value before handleSaveFarmName runs.
                    // isSavingRef + setting false inside handleSaveFarmName handles cleanup instead.
                  }}
                  placeholder="Enter farm name..."
                  placeholderTextColor={WunderGrowColors.locked}
                  maxLength={25}
                />
                <TouchableOpacity
                  style={[styles.saveButton, { backgroundColor: WunderGrowColors.primary }]}
                  onPress={handleSaveFarmName}>
                  <ThemedText style={styles.saveButtonText}>Save</ThemedText>
                </TouchableOpacity>
              </View>
              <ThemedText style={styles.inputHint}>Kid-friendly names only! Profanity will be censored.</ThemedText>
            </View>
          </>
        )}

        {/* ── Preferences ── */}
        <SectionHeader label={t('settings_pref_header')} />
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: dividerColor }]}>

          <SettingsRow
            icon="language-outline"
            label={t('settings_language')}
            onPress={handleSelectLanguage}
            showChevron
            right={
              <ThemedText style={styles.languageValue}>
                {language.flag}  {language.label}
              </ThemedText>
            }
          />
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />

          <SettingsRow
            icon="notifications-outline"
            label={t('settings_notifications')}
            sublabel={t('settings_notif_sub')}
            right={
              <Switch
                value={notifications}
                onValueChange={toggleNotifications}
                trackColor={{ false: WunderGrowColors.locked, true: WunderGrowColors.pastelMid }}
                thumbColor={notifications ? WunderGrowColors.primary : '#f4f3f4'}
              />
            }
          />
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />

          <SettingsRow
            icon="volume-medium-outline"
            label={t('settings_sound')}
            sublabel={t('settings_sound_sub')}
            right={
              <Switch
                value={sound}
                onValueChange={toggleSound}
                trackColor={{ false: WunderGrowColors.locked, true: WunderGrowColors.pastelMid }}
                thumbColor={sound ? WunderGrowColors.primary : '#f4f3f4'}
              />
            }
          />
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />

          <SettingsRow
            icon="moon-outline"
            label={t('settings_dark_mode')}
            sublabel={darkModeOverride === null ? t('settings_dark_system') : undefined}
            right={
              <Switch
                value={isDark}
                onValueChange={toggleDarkMode}
                trackColor={{ false: WunderGrowColors.locked, true: WunderGrowColors.pastelMid }}
                thumbColor={isDark ? WunderGrowColors.primary : '#f4f3f4'}
              />
            }
          />
        </View>

        {/* ── Account ── */}
        {(role !== 'student' && role !== 'child') && (
          <>
            <SectionHeader label={t('settings_account_header')} />
            <View style={[styles.card, { backgroundColor: cardBg, borderColor: dividerColor }]}>
              <SettingsRow
                icon="mail-outline"
                label={t('settings_email_label')}
                sublabel={user?.email ?? '—'}
                onPress={user?.email ? () => Share.share({ message: user.email! }) : undefined}
              />
              <View style={[styles.divider, { backgroundColor: dividerColor }]} />
              <SettingsRow
                icon="lock-closed-outline"
                label={t('settings_change_pw')}
                sublabel={t('settings_change_pw_sub')}
                onPress={handleChangePassword}
                showChevron
              />
            </View>
          </>
        )}

        {/* ── About ── */}
        <SectionHeader label={t('settings_about_header')} />
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: dividerColor }]}>
          <SettingsRow
            icon="information-circle-outline"
            label={t('settings_version_label')}
            sublabel="WunderGrow v1.0.0"
          />
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />
          <SettingsRow
            icon="mail-open-outline"
            label={t('settings_contact_label')}
            sublabel="support@wundergrow.app"
            onPress={() => Linking.openURL('mailto:support@wundergrow.app')}
            showChevron
          />
        </View>

        {/* ── Log out ── */}
        <TouchableOpacity
          style={[styles.logoutButton, loggingOut && styles.logoutDisabled]}
          onPress={handleLogout}
          disabled={loggingOut}
          activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={20} color="#fff" style={styles.logoutIcon} />
          <ThemedText style={styles.logoutText}>
            {loggingOut ? t('settings_logging_out') : t('settings_logout')}
          </ThemedText>
        </TouchableOpacity>

      </ScrollView>

      {/* ── Language picker modal ── */}
      <Modal
        visible={showLangPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowLangPicker(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowLangPicker(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: cardBg }]}>
            <View style={[styles.modalHandle, { backgroundColor: dividerColor }]} />
            <ThemedText style={styles.modalTitle}>{t('settings_lang_picker_title')}</ThemedText>
            {LANGUAGES.map((lang, i) => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.modalOption,
                  i < LANGUAGES.length - 1 && { borderBottomWidth: 1, borderBottomColor: dividerColor },
                ]}
                onPress={() => { pickLanguage(lang); setShowLangPicker(false); }}
                activeOpacity={0.6}>
                <ThemedText style={styles.modalOptionFlag}>{lang.flag}</ThemedText>
                <ThemedText style={styles.modalOptionLabel}>{lang.label}</ThemedText>
                {lang.code === languageCode && (
                  <Ionicons name="checkmark" size={20} color={WunderGrowColors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 160, flexGrow: 1 },

  pageTitle: {
    fontSize: 28,
    lineHeight: 40,
    fontFamily: 'Nunito_800ExtraBold',
    marginBottom: 20,
    color: WunderGrowColors.primaryDark,
  },

  // Profile card
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: WunderGrowColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: { fontSize: 26, lineHeight: 34, fontFamily: 'Nunito_800ExtraBold', color: '#fff' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 18, fontFamily: 'Nunito_700Bold', marginBottom: 2, color: WunderGrowColors.primaryDark },
  profileEmail: { fontSize: 13, color: WunderGrowColors.primary, marginBottom: 6 },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WunderGrowColors.pastelLight,
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  levelBadgeText: {
    fontSize: 12,
    fontFamily: 'Nunito_600SemiBold',
    color: WunderGrowColors.primaryDark,
  },

  // XP card
  xpCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1.5,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  xpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  xpLabel: { fontSize: 14, fontFamily: 'Nunito_600SemiBold', color: WunderGrowColors.primaryDark },
  xpValue: { fontSize: 13, color: WunderGrowColors.primary },
  xpTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: WunderGrowColors.pastelLight,
    overflow: 'hidden',
    marginBottom: 6,
  },
  xpFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: WunderGrowColors.primary,
  },
  xpHint: { fontSize: 12, color: WunderGrowColors.primary, textAlign: 'right' },

  // Section header
  sectionHeader: {
    fontSize: 12,
    fontFamily: 'Nunito_700Bold',
    color: WunderGrowColors.primary,
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 4,
  },

  // Grouped card
  card: {
    borderRadius: 20,
    marginBottom: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },

  // Row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  rowIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowCenter: { flex: 1 },
  rowLabel: { fontSize: 15, fontFamily: 'Nunito_600SemiBold' },
  rowSublabel: { fontSize: 12, color: WunderGrowColors.primary, marginTop: 1 },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },

  divider: { height: 1, marginLeft: 64 },

  languageValue: { fontSize: 14, color: WunderGrowColors.primary },

  // Logout
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: WunderGrowColors.incorrect,
    height: 52,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    shadowColor: WunderGrowColors.incorrect,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  logoutDisabled: { opacity: 0.6 },
  logoutIcon: { marginRight: 8 },
  logoutText: { color: '#fff', fontSize: 16, fontFamily: 'Nunito_700Bold' },

  // Language picker modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 100,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontFamily: 'Nunito_700Bold',
    textAlign: 'center',
    marginBottom: 12,
    color: WunderGrowColors.primary,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    gap: 12,
  },
  modalOptionFlag: { fontSize: 24, lineHeight: 34 },
  modalOptionLabel: { flex: 1, fontSize: 16, fontFamily: 'Nunito_600SemiBold' },

  // Farm Name specialized styles
  inputLabel: {
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
    color: WunderGrowColors.primary,
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  textInput: {
    flex: 1,
    height: 44,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
    fontFamily: 'Nunito_400Regular',
  },
  saveButton: {
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontFamily: 'Nunito_700Bold',
  },
  inputHint: {
    fontSize: 12,
    color: WunderGrowColors.primary,
    marginTop: 8,
    fontFamily: 'Nunito_400Regular',
  },
});