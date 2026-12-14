import { Image, StyleSheet } from 'react-native';

interface ModuleImageProps {
  source: string;
  style?: object;
}

// renders either a remote URL or a local asset key
const LOCAL_ASSETS: Record<string, any> = {
  // add local asset mappings here as needed
  // e.g. 'mealworm-lifecycle': require('@/assets/images/mealworm-lifecycle.png'),
};

export function ModuleImage({ source, style }: ModuleImageProps) {
  const imageSource = LOCAL_ASSETS[source]
    ? LOCAL_ASSETS[source]
    : { uri: source };

  return <Image source={imageSource} style={[styles.image, style]} resizeMode="contain" />;
}

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginVertical: 12,
  },
});
