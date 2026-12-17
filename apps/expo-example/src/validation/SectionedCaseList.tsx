import { useRouter } from 'expo-router';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

export type CaseCard = { id: string; title: string; desc: string };
export type CaseSection = { id: string; title: string; data: CaseCard[] };

export function SectionedCaseList({
  moduleId,
  sections,
}: {
  moduleId: string;
  sections: CaseSection[];
}) {
  const router = useRouter();
  return (
    <SectionList
      style={styles.list}
      sections={sections}
      keyExtractor={(row) => row.id}
      stickySectionHeadersEnabled
      renderSectionHeader={({ section }) => (
        <View style={styles.header}>
          <Text style={styles.headerText}>{section.title}</Text>
        </View>
      )}
      renderSectionFooter={() => <View style={styles.footer} />}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          testID={`${moduleId}-${item.id}`}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          onPress={() =>
            router.navigate({
              pathname: '/case/[id]',
              params: { id: item.id, title: item.title, module: moduleId },
            })
          }>
          <Text style={styles.title}>
            {item.id} {item.title}
          </Text>
          <Text style={styles.description}>{item.desc}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, width: '100%' },
  header: { paddingHorizontal: 4, paddingVertical: 8 },
  headerText: { color: '#999999', fontSize: 18, fontWeight: '600' },
  footer: { height: 8 },
  card: {
    marginTop: 8,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
  },
  pressed: { opacity: 0.7 },
  title: { color: '#333333', fontSize: 15 },
  description: { color: '#666666', marginTop: 2, fontSize: 12, fontWeight: '200' },
});
