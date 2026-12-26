import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export type CaseCard = { id: string; title: string; desc: string };
export type CaseSection = { id: string; title: string; data: CaseCard[] };
export type DisplayCaseCard<T extends { id: string; title: string }> = T & { displayId: string };
export type DisplayCaseSection<T extends { id: string; title: string }> = {
  id: string;
  title: string;
  displayTitle: string;
  data: DisplayCaseCard<T>[];
};

export function normalizeCaseSections<T extends { id: string; title: string }>(
  sections: { id?: string; title: string; data: T[] }[]
): DisplayCaseSection<T>[] {
  return sections.map((section, sectionIndex) => {
    const sectionCode = `F-${String(sectionIndex + 1).padStart(2, '0')}`;
    const displayTitle = /^F-\d{2}\b/.test(section.title)
      ? section.title.replace(/^F-\d{2}\s*/, `${sectionCode} `)
      : `${sectionCode} ${section.title}`;
    return {
      id: section.id ?? sectionCode,
      title: section.title,
      displayTitle,
      data: section.data.map((item, itemIndex) => ({
        ...item,
        displayId: `${sectionCode}-${String(itemIndex + 1).padStart(3, '0')}`,
      })),
    };
  });
}

export function SectionedCaseList({
  moduleId,
  sections,
}: {
  moduleId: string;
  sections: CaseSection[];
}) {
  const router = useRouter();
  const normalizedSections = normalizeCaseSections(sections);
  return (
    <View style={styles.list}>
      {normalizedSections.map((section) => (
        <View key={section.id}>
          <View style={styles.header}>
            <Text style={styles.headerText}>{section.displayTitle}</Text>
          </View>
          {section.data.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              testID={`${moduleId}-${item.id}`}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
              onPress={() =>
                router.navigate({
                  pathname: '/case/[id]',
                  params: {
                    id: item.id,
                    displayId: item.displayId,
                    title: item.title,
                    module: moduleId,
                  },
                })
              }>
              <Text style={styles.title}>
                {item.displayId} {item.title}
              </Text>
              <Text style={styles.description}>{item.desc}</Text>
            </Pressable>
          ))}
          <View style={styles.footer} />
        </View>
      ))}
    </View>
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
