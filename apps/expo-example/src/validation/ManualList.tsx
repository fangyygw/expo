import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export function ManualList({
  module,
  entries,
  sectionIndex = 2,
}: {
  module: string;
  entries: [string, string, string][];
  sectionIndex?: number;
}) {
  const router = useRouter();
  const sectionCode = `F-${String(sectionIndex).padStart(2, '0')}`;
  return (
    <View style={{ gap: 9, marginTop: 14, marginBottom: 14 }}>
      <Text style={{ fontSize: 18, fontWeight: '600', color: '#657080' }}>
        {sectionCode} 真机操作（{entries.length}）
      </Text>
      {entries.map(([id, title, description], i) => {
        const displayId = `${sectionCode}-${String(i + 1).padStart(3, '0')}`;
        return (
          <Pressable
            key={id}
            testID={module + '-' + id}
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: '/case/[id]', params: { module, id, displayId, title } })
            }
            style={({ pressed }) => ({
              padding: 13,
              borderRadius: 10,
              backgroundColor: 'white',
              opacity: pressed ? 0.65 : 1,
            })}>
            <Text style={{ fontSize: 15, color: '#233142' }}>
              {displayId} {title}
            </Text>
            <Text style={{ fontSize: 13, color: '#657080', marginTop: 6 }}>{description}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
