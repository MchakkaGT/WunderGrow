import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import 'react-native-reanimated';
import {
  useFonts,
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';
import { LogBox } from 'react-native';

LogBox.ignoreLogs(['THREE.Clock: This module has been deprecated', 'THREE.Clock']);

import { LanguageContextProvider } from '@/contexts/language-context';
import { ThemeContextProvider } from '@/contexts/theme-context';
import { useLanguageContext } from '@/contexts/language-context';
import { useThemeContext } from '@/contexts/theme-context';
import { useAuth } from '@/hooks/use-auth';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { loadUserPreferences, updateLastActive } from '@/services/firebase';
import { Colors, WunderGrowColors } from '@/constants/theme';
import { useRole } from '@/hooks/use-role';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

function RootLayoutInner() {
  const colorScheme = useColorScheme();
  const { user, loading: authLoading } = useAuth();
  const { role, loading: roleLoading } = useRole();
  const segments = useSegments();
  const router = useRouter();
  const { setLanguage } = useLanguageContext();
  const { setDarkModeOverride } = useThemeContext();

  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });



  const rootNavigationState = useRootNavigationState();

  useEffect(() => {
    if (fontsLoaded && !authLoading && !roleLoading) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, authLoading, roleLoading]);

  // Load preferences from Firebase as soon as the user is known
  useEffect(() => {
    if (!user?.uid) return;
    updateLastActive(user.uid);
    loadUserPreferences(user.uid).then((prefs) => {
      if (!prefs) return;
      setLanguage(prefs.language);
      if (prefs.darkMode !== undefined) setDarkModeOverride(prefs.darkMode);
      // Keep local cache in sync for fast cold-starts
      AsyncStorage.setItem('@wundergrow/language', prefs.language);
      AsyncStorage.setItem('@wundergrow/notifications', String(prefs.notifications));
      AsyncStorage.setItem('@wundergrow/sound', String(prefs.sound));
    });
  }, [user?.uid]);

  useEffect(() => {
    if (authLoading || roleLoading || !fontsLoaded) return;
    if (!rootNavigationState?.key) return; // Wait until navigation tree is fully mounted

    const inAuthGroup = segments[0] === '(auth)';
    // Bypass email verification for students/children since they don't have real emails
    const isVerified = user?.emailVerified || role === 'student' || role === 'child';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)');
    } else if (user && !isVerified && segments[1] !== 'verify') {
      router.replace('/(auth)/verify');
    } else if (user && isVerified && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, role, authLoading, roleLoading, fontsLoaded, segments, router, rootNavigationState?.key]);

  // Removed the 'return null' check so the Stack can mount properly behind the SplashScreen
  // WunderGrubs brand-themed navigation (teal-forward)
  const KidLightTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: Colors.light.tint,
      background: Colors.light.background,
      card: WunderGrowColors.cardBg,
      text: Colors.light.text,
      border: WunderGrowColors.cardBorder,
    },
  };

  const KidDarkTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: Colors.dark.tint,
      background: Colors.dark.background,
      card: WunderGrowColors.cardBgDark,
      text: Colors.dark.text,
      border: WunderGrowColors.cardBorderDark,
    },
  };

  return (
    <ThemeProvider value={colorScheme === 'dark' ? KidDarkTheme : KidLightTheme}>
      <Stack>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="lesson" options={{ presentation: 'modal', title: 'Lesson', headerShown: false }} />
        <Stack.Screen name="quiz" options={{ presentation: 'modal', title: 'Quiz', headerShown: false }} />
        <Stack.Screen name="interactive" options={{ presentation: 'modal', title: 'Activity', headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <LanguageContextProvider>
      <ThemeContextProvider>
        <RootLayoutInner />
      </ThemeContextProvider>
    </LanguageContextProvider>
  );
}
