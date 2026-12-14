import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { get, ref } from 'firebase/database';
import { database } from '@/services/firebase';

export default function StudentLoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useAuth();
  const isDark = useColorScheme() === 'dark';
  const router = useRouter();

  const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const inputText = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password.');
      return;
    }

    setLoading(true);
    setError('');
    
    // We append a fake domain since Firebase Auth requires an email
    // Or we could look up the student's email from a usernames mapping in DB
    // A simple mapping: username + '@student.wundergrow.com'
    const email = `${username.trim().toLowerCase()}@student.wundergrow.com`;

    try {
      await signIn(email, password, 'student');
    } catch (err: any) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: bgColor }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner}>
        <ThemedText style={styles.emoji}>🎒</ThemedText>
        <ThemedText type="title" style={[styles.appTitle, { color: heading }]}>Student Login</ThemedText>
        <ThemedText style={styles.subtitle}>Enter your username and password</ThemedText>

        <TextInput
          style={[styles.input, { backgroundColor: cardBg, borderColor: cardBorder, color: inputText }]}
          placeholder="Username"
          placeholderTextColor={isDark ? WunderGrowColors.mutedDark : WunderGrowColors.locked}
          value={username}
          onChangeText={(text) => {
            setUsername(text);
            setError('');
          }}
          autoCapitalize="none"
        />

        <TextInput
          style={[styles.input, { backgroundColor: cardBg, borderColor: cardBorder, color: inputText }]}
          placeholder="Password"
          placeholderTextColor={isDark ? WunderGrowColors.mutedDark : WunderGrowColors.locked}
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setError('');
          }}
          secureTextEntry
          autoCapitalize="none"
        />

        {error ? (
          <View style={[styles.generalErrorBox, isDark && { backgroundColor: WunderGrowColors.redBgDark }]}>
            <ThemedText style={styles.generalErrorText}>{error}</ThemedText>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          <ThemedText style={styles.buttonText}>
            {loading ? 'Logging in...' : 'Login'}
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ThemedText style={styles.backButtonText}>← Go Back</ThemedText>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inner: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  emoji: {
    fontSize: 48,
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
    marginBottom: 40,
    fontFamily: 'Nunito_600SemiBold',
  },
  input: {
    height: 52,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 16,
    fontSize: 16,
    fontFamily: 'Nunito_400Regular',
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
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: WunderGrowColors.white,
    fontSize: 18,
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
