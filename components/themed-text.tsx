import { StyleSheet, Text, type TextProps } from 'react-native';

import { useThemeColor } from '@/hooks/use-theme-color';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        styles.base,
        { color },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: 'Nunito_400Regular',
  },
  default: {
    fontSize: 16,
    lineHeight: 26,
  },
  defaultSemiBold: {
    fontSize: 16,
    lineHeight: 26,
    fontFamily: 'Nunito_600SemiBold',
  },
  title: {
    fontSize: 30,
    fontFamily: 'Nunito_800ExtraBold',
    lineHeight: 44,
  },
  subtitle: {
    fontSize: 20,
    lineHeight: 30,
    fontFamily: 'Nunito_700Bold',
  },
  link: {
    lineHeight: 30,
    fontSize: 16,
    color: '#21B5BC',
  },
});
