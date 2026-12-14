import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';

interface FullScreenImageModalProps {
  visible: boolean;
  source: any;
  onClose: () => void;
}

export function FullScreenImageModal({ visible, source, onClose }: FullScreenImageModalProps) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <SafeAreaView style={styles.safeArea} pointerEvents="box-none">
          <Pressable style={styles.closeButton} onPress={onClose} hitSlop={12}>
            <ThemedText style={styles.closeText}>✕</ThemedText>
          </Pressable>
          <View style={styles.imageWrap} pointerEvents="none">
            {source && (
              <Image source={source} style={styles.image} resizeMode="contain" />
            )}
          </View>
        </SafeAreaView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
  },
  safeArea: {
    flex: 1,
  },
  imageWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 16,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    color: '#fff',
    fontSize: 20,
    fontFamily: 'Nunito_700Bold',
    lineHeight: 24,
  },
});
