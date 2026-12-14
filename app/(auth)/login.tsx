import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [forgotPasswordMessage, setForgotPasswordMessage] = useState('');
  const { signIn, sendPasswordReset } = useAuth();
  const { t } = useTranslation();
  const isDark = useColorScheme() === 'dark';
  const { role, source } = useLocalSearchParams<{ role: string, source: string }>();
  const router = useRouter();

  const roleText = role === 'teacher' ? 'Teacher Login' : role === 'parent' ? 'Parent Login' : t('auth_subtitle');

  const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const inputText = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;

  const validate = () => {
    const newErrors: typeof errors = {};
    if (!email.trim()) newErrors.email = t('auth_err_email_required');
    if (!password.trim()) newErrors.password = t('auth_err_password_required');
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    setForgotPasswordMessage('');
    if (!validate()) return;

    setLoading(true);
    setErrors({});
    try {
      await signIn(email.trim(), password, role || 'individual');
    } catch (error: any) {
      const code: string = error.code ?? '';
      const message: string = error.message ?? '';
      const isCredentialError =
        code.includes('wrong-password') ||
        code.includes('invalid-credential') ||
        code.includes('invalid-email') ||
        code.includes('user-not-found') ||
        code.includes('user-disabled') ||
        message.toLowerCase().includes('password') ||
        message.toLowerCase().includes('credential') ||
        message.toLowerCase().includes('user');
      setErrors({
        general: isCredentialError
          ? t('auth_err_invalid_credentials')
          : message || t('auth_err_generic'),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrors({});
    if (!email.trim()) {
      setErrors({ email: t('auth_err_enter_email') });
      return;
    }
    try {
      await sendPasswordReset(email.trim());
      setForgotPasswordMessage(t('auth_reset_sent'));
    } catch (error: any) {
      setErrors({ general: error.message });
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: bgColor }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <ThemedText style={styles.emoji}>🌱</ThemedText>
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
          autoCapitalize="none"
          textContentType="oneTimeCode"
        />
        {errors.password ? (
          <ThemedText style={styles.errorText}>{errors.password}</ThemedText>
        ) : null}

        {errors.general ? (
          <View style={[styles.generalErrorBox, isDark && { backgroundColor: WunderGrowColors.redBgDark }]}>
            <ThemedText style={styles.generalErrorText}>{errors.general}</ThemedText>
          </View>
        ) : null}

        {forgotPasswordMessage ? (
          <View style={[styles.successBox, isDark && { backgroundColor: WunderGrowColors.correctBgDark }]}>
            <ThemedText style={styles.successText}>{forgotPasswordMessage}</ThemedText>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          <ThemedText style={styles.buttonText}>
            {loading ? t('auth_logging_in') : t('auth_login')}
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPassword}>
          <ThemedText style={styles.forgotPasswordText}>{t('auth_forgot_pw')}</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push({ pathname: '/(auth)/register', params: { role, source } })} style={styles.link}>
          <ThemedText style={styles.linkText}>
            {t('auth_no_account')}<ThemedText style={styles.linkBold}>{t('auth_register_link')}</ThemedText>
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
  successBox: {
    backgroundColor: WunderGrowColors.pastelLight,
    borderWidth: 1.5,
    borderColor: WunderGrowColors.primary,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  successText: {
    color: WunderGrowColors.primaryDark,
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
  forgotPassword: {
    marginTop: 16,
    alignSelf: 'center',
    padding: 8,
  },
  forgotPasswordText: {
    color: WunderGrowColors.primary,
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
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