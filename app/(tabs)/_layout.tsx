import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors, WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useFarm } from '@/hooks/use-farm';
import { useTranslation } from '@/hooks/use-translation';
import { useRole } from '@/hooks/use-role';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();
  const isDark = colorScheme === 'dark';
  const { readyCount } = useFarm();
  const { role, loading } = useRole();

  if (loading) return null;

  const isAdmin = role === 'teacher' || role === 'parent';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        tabBarInactiveTintColor: Colors[colorScheme ?? 'light'].tabIconDefault,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarLabelStyle: {
          fontFamily: 'Nunito_600SemiBold',
          fontSize: 11,
        },
        tabBarStyle: {
          backgroundColor: isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg,
          borderTopColor: isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
        },
        tabBarIconStyle: {
          marginBottom: 0,
        },
      }}>
      
      <Tabs.Screen
        name="index"
        options={{
          title: t('tab_farm'),
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="leaf.fill" color={color} />,
          href: isAdmin ? null : undefined,
          tabBarBadge: readyCount > 0 ? readyCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: WunderGrowColors.red,
            color: '#fff',
            fontSize: 11,
            fontFamily: 'Nunito_700Bold',
            minWidth: 18,
            height: 18,
          },
        }}
      />
      
      <Tabs.Screen
        name="modules"
        options={{
          title: t('tab_modules'),
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="book.fill" color={color} />,
          href: isAdmin ? null : undefined,
        }}
      />
      
      <Tabs.Screen
        name="shop"
        options={{
          title: t('tab_shop'),
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="cart.fill" color={color} />,
          href: isAdmin ? null : undefined,
        }}
      />
      
      <Tabs.Screen
        name="badges"
        options={{
          title: t('tab_badges'),
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="star.fill" color={color} />,
          href: isAdmin ? null : undefined,
        }}
      />
      
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Admin Dashboard',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="person.3.fill" color={color} />,
          href: isAdmin ? undefined : null,
        }}
      />
      
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tab_settings'),
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="gearshape.fill" color={color} />,
        }}
      />
    </Tabs>
  );
}
