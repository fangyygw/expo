import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export function ManualList({
  module,
  entries,
}: {
  module: string;
  entries: [string, string, string][];
}) {
  const router = useRouter();
  return (
    <View style={{ gap: 9, marginBottom: 14 }}>
      <Text style={{ fontSize: 18, fontWeight: '600', color: '#657080' }}>
        F-11 真机操作（{entries.length}）
      </Text>
      {entries.map(([id, title, description]) => (
        <Pressable
          key={id}
          testID={module + '-' + id}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/case/[id]', params: { module, id, title } })}
          style={({ pressed }) => ({
            padding: 13,
            borderRadius: 10,
            backgroundColor: 'white',
            opacity: pressed ? 0.65 : 1,
          })}>
          <Text style={{ fontSize: 15, color: '#233142' }}>
            {id} {title}
          </Text>
          <Text style={{ fontSize: 13, color: '#657080', marginTop: 6 }}>{description}</Text>
        </Pressable>
      ))}
    </View>
  );
}
