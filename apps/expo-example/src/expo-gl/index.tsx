import { useRouter } from 'expo-router';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { normalizeCaseSections, type DisplayCaseCard } from '../validation/SectionedCaseList';
import { expoGLSections, type GLCaseSpec } from './config';
import meta from './meta';

export default function ExpoGL() {
  const router = useRouter();
  const normalizedSections = normalizeCaseSections(expoGLSections);

  function itemClick(cell: DisplayCaseCard<GLCaseSpec>) {
    router.navigate({
      pathname: '/case/[id]',
      params: { id: cell.id, displayId: cell.displayId, title: cell.title, module: meta.id },
    });
  }

  return (
    <View style={styles.container}>
      <SectionList
        style={styles.list}
        sections={normalizedSections}
        keyExtractor={row => row.id}
        scrollEnabled={false}
        renderSectionHeader={({ section }) => (
          <View style={styles.header}>
            <Text style={styles.headerText}>{section.displayTitle}</Text>
          </View>
        )}
        renderSectionFooter={() => <View style={styles.sectionFooter} />}
        renderItem={({ item: row }) => (
          <View style={styles.row}>
            <Pressable
              style={({ pressed }) => [
                styles.cell,
                pressed && styles.cellPressed,
              ]}
              onPress={() => itemClick(row)}
            >
              <Text style={styles.text}>{row.displayId} {row.title}</Text>
              <Text style={styles.desc}>{row.desc}</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    flex: 1,
    width: '100%',
  },
  header: {
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  headerText: {
    color: '#999999',
    fontSize: 18,
    fontWeight: '600',
  },
  sectionFooter: {
    height: 8,
  },
  text: {
    color: '#333333',
    fontSize: 15,
    fontWeight: '400',
  },
  desc: {
    color: '#666666',
    marginTop: 2,
    fontSize: 12,
    fontWeight: '200',
  },
  row: {
    flexDirection: 'row',
    paddingHorizontal: 0,
    gap: 8,
    marginTop: 8,
  },
  cell: {
    flex: 1,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    borderRadius: 8,
    alignItems: 'flex-start',
    padding: 12,
    justifyContent: 'center',
  },
  cellPressed: {
    opacity: 0.7,
  },
});
