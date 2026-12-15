/* eslint-disable @stylistic/quotes */
import { useRouter } from 'expo-router';
import { View, StyleSheet, Text, SectionList, Pressable } from 'react-native';
import { expoScreenOrientationSections, Item } from './config';

export function ExpoScreenOrientation() {
  const router = useRouter();
  function itemClick(cell: Item) {
    router.navigate({
      pathname: "/case/" + cell.id,
      params: { id: cell.id, title: cell.title, module: "expo-screen-orientation" },
    });
  }
  return (
    <View style={styles.container}>
      <SectionList
        style={styles.list}
        sections={expoScreenOrientationSections}
        keyExtractor={(row, _) => row.id}
        stickySectionHeadersEnabled
        renderSectionHeader={({ section }) => (
          <View style={styles.header}>
            <Text style={styles.headerText}>{section.title}</Text>
          </View>
        )}
        renderSectionFooter={() => <View style={{ height: 8 }} />}
        renderItem={({ item: row }) => (
          <View style={styles.row}>
            <Pressable
              key={row.id}
              style={({ pressed }) => [
                styles.cell,
                pressed && styles.cellPressed,
              ]}
              onPress={() => itemClick(row)}
            >
              <Text style={styles.text}>{ row.id} {row.title}</Text>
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
    width: "100%",
  },
  header: {
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  headerText: {
    color: "#999999",
    fontSize: 18,
    fontWeight: "600",
  },
  text: {
    color: "#333333",
    fontSize: 15,
    fontWeight: "400",
  },
  desc: {
    color: "#666666",
    marginTop: 2,
    fontSize: 12,
    fontWeight: "200",
  },
  row: {
    flexDirection: "row",
    paddingHorizontal: 0,
    gap: 8,
    marginTop: 8,
  },
  cell: {
    flex: 1,
    backgroundColor: "#ffffff",
    shadowColor: "#000000",
    borderRadius: 8,
    alignItems: "flex-start",
    padding: 12,
    justifyContent: "center",
  },
  cellPressed: {
    opacity: 0.7,
  },
});
