import { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/hooks/use-auth';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';

export default function RegisterScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
    general?: string;
  }>({});
  const { signUp } = useAuth();
  const { t } = useTranslation();
  const isDark = useColorScheme() === 'dark';
  const { role, source } = useLocalSearchParams<{ role: string, source: string }>();
  const router = useRouter();

  const roleText = role === 'teacher' ? 'Teacher Registration' : role === 'parent' ? 'Parent Registration' : t('auth_create_account');

  const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const inputText = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;

  const validate = () => {
    const newErrors: typeof errors = {};

    if (!email.trim()) {
      newErrors.email = t('auth_err_email_required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = t('auth_err_invalid_email');
    }

    if (!password.trim()) {
      newErrors.password = t('auth_err_password_required');
    } else if (password.length < 6) {
      newErrors.password = t('auth_err_password_length');
    }

    if (!confirmPassword.trim()) {
      newErrors.confirmPassword = t('auth_err_confirm_required');
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = t('auth_err_passwords_match');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setLoading(true);
    setErrors({});
    try {
      await signUp(email.trim(), password, role || 'individual');
    } catch (error: any) {
      const message: string = error.message ?? 'An error occurred';
      if (
        message.toLowerCase().includes('already') ||
        message.toLowerCase().includes('in use') ||
        message.toLowerCase().includes('registered') ||
        message.toLowerCase().includes('exists')
      ) {
        setErrors({ email: t('auth_err_email_exists') });
      } else {
        setErrors({ general: message });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: bgColor }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <ThemedText style={styles.emoji}>🌿</ThemedText>
        <ThemedText type="title" style={[styles.appTitle, { color: heading }]}>WunderGrow</ThemedText>
        <ThemedText style={styles.subtitle}>{roleText}</ThemedText>

        <TextInput
          style={[styles.input, { backgroundColor: cardBg, borderColor: cardBorder, color: inputText }, errors.email ? styles.inputError : null]}
          placeholder={t('auth_email')}
          placeholderTextColor={isDark ? WunderGrowColors.mutedDark : WunderGrowColors.locked}
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
          }}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        {errors.email ? (
          <ThemedText style={styles.errorText}>{errors.email}</ThemedText>
        ) : null}

        <TextInput
          style={[styles.input, { backgroundColor: cardBg, borderColor: cardBorder, color: inputText }, errors.password ? styles.inputError : null]}
          placeholder={t('auth_password')}
          placeholderTextColor={isDark ? WunderGrowColors.mutedDark : WunderGrowColors.locked}
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
          }}
          secureTextEntry
          textContentType="oneTimeCode"
        />
        {errors.password ? (
          <ThemedText style={styles.errorText}>{errors.password}</ThemedText>
        ) : null}

        <TextInput
          style={[styles.input, { backgroundColor: cardBg, borderColor: cardBorder, color: inputText }, errors.confirmPassword ? styles.inputError : null]}
          placeholder={t('auth_confirm_pw')}
          placeholderTextColor={isDark ? WunderGrowColors.mutedDark : WunderGrowColors.locked}
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
          }}
          secureTextEntry
          textContentType="oneTimeCode"
        />
        {errors.confirmPassword ? (
          <ThemedText style={styles.errorText}>{errors.confirmPassword}</ThemedText>
        ) : null}

        {errors.general ? (
          <View style={[styles.generalErrorBox, isDark && { backgroundColor: WunderGrowColors.redBgDark }]}>
            <ThemedText style={styles.generalErrorText}>{errors.general}</ThemedText>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleRegister}
          disabled={loading}
        >
          <ThemedText style={styles.buttonText}>
            {loading ? t('auth_creating') : t('auth_register_link')}
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push({ pathname: '/(auth)/login', params: { role, source } })} style={styles.link}>
          <ThemedText style={styles.linkText}>
            {t('auth_have_account')}<ThemedText style={styles.linkBold}>{t('auth_login_link')}</ThemedText>
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ThemedText style={styles.backButtonText}>← Go Back</ThemedText>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: WunderGrowColors.pastelBg,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  emoji: {
    fontSize: 48,
    lineHeight: 72,
    textAlign: 'center',
    marginBottom: 8,
  },
  appTitle: {
    textAlign: 'center',
    color: WunderGrowColors.primaryDark,
    marginBottom: 4,
  },
  subtitle: {
    textAlign: 'center',
    color: WunderGrowColors.primary,
    marginBottom: 40,
    fontFamily: 'Nunito_600SemiBold',
  },
  input: {
    height: 52,
    borderWidth: 1.5,
    borderColor: WunderGrowColors.cardBorder,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 6,
    fontSize: 16,
    fontFamily: 'Nunito_400Regular',
    backgroundColor: WunderGrowColors.cardBg,
    color: WunderGrowColors.primaryDark,
  },
  inputError: {
    borderColor: WunderGrowColors.incorrect,
    backgroundColor: WunderGrowColors.incorrectSoft,
  },
  errorText: {
    color: WunderGrowColors.incorrect,
    fontSize: 12,
    marginBottom: 10,
    marginLeft: 4,
    fontFamily: 'Nunito_600SemiBold',
  },
  generalErrorBox: {
    backgroundColor: WunderGrowColors.incorrectSoft,
    borderWidth: 1.5,
    borderColor: WunderGrowColors.incorrect,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  generalErrorText: {
    color: WunderGrowColors.incorrect,
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'Nunito_600SemiBold',
  },
  button: {
    backgroundColor: WunderGrowColors.primary,
    height: 54,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: WunderGrowColors.primary,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: WunderGrowColors.white,
    fontSize: 18,
    fontFamily: 'Nunito_700Bold',
  },
  link: {
    marginTop: 24,
    alignSelf: 'center',
  },
  linkText: {
    fontSize: 14,
    textAlign: 'center',
  },
  linkBold: {
    color: WunderGrowColors.primary,
    fontFamily: 'Nunito_700Bold',
  },
  backButton: {
    marginTop: 16,
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: WunderGrowColors.primary,
    backgroundColor: WunderGrowColors.cardBg,
  },
  backButtonText: {
    color: WunderGrowColors.primaryDark,
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
  },
});