import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export function ChoiceList({
  title,
  dark,
  onClose,
  children,
}: {
  title?: string;
  dark: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable accessibilityLabel="Dismiss" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          accessibilityViewIsModal
          style={[styles.panel, { backgroundColor: dark ? '#222' : 'white' }]}>
          {!!title && (
            <Text style={[styles.title, { color: dark ? '#ccc' : '#666' }]}>{title}</Text>
          )}
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#0006',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  panel: { maxWidth: 440, width: '100%', maxHeight: '80%', borderRadius: 20, paddingVertical: 8 },
  title: { fontSize: 14, fontWeight: '600', paddingHorizontal: 20, paddingVertical: 10 },
});
