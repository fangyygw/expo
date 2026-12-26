import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { expoLinearGradientSections, type LinearGradientCaseSpec } from './config';
import meta from './meta';

export default function ExpoLinearGradient() {
  const router = useRouter();

  function itemClick(cell: LinearGradientCaseSpec) {
    router.navigate({
      pathname: '/case/[id]',
      params: { id: cell.id, title: cell.title, module: meta.id },
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.list}>
        {expoLinearGradientSections.map((section, sectionIndex) => (
          <View key={`${section.title}-${sectionIndex}`}>
            <View style={styles.header}>
              <Text style={styles.headerText}>{section.title}</Text>
            </View>
            {section.data.map(row => (
              <View key={row.id} style={styles.row}>
                <Pressable
                  style={({ pressed }) => [
                    styles.cell,
                    pressed && styles.cellPressed,
                  ]}
                  onPress={() => itemClick(row)}
                >
                  <Text style={styles.text}>{row.id} {row.title}</Text>
                  <Text style={styles.desc}>{row.desc}</Text>
                </Pressable>
              </View>
            ))}
            <View style={styles.sectionFooter} />
          </View>
        ))}
      </View>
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
