import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View, Text, StyleSheet, TextInput } from 'react-native';
import { catalogs, groupTitles } from './apiCatalog';
import { clipboardSubscriptionMethod, methodScenarios, refMethods } from './methodScenarios';
import { apiName, type PublicItem } from './publicTypes';

const partialMethodCoverage = new Set(['expo-file-system', 'expo-video']);

function getPublicItems(moduleId: string) {
  const items = catalogs[moduleId]?.();
  const methods = methodScenarios[moduleId];
  if (partialMethodCoverage.has(moduleId)) {
    return items;
  }
  if (methods && items) {
    const documented = items.filter((item) => methods[item.key]);
    for (const item of refMethods[moduleId] ?? []) {
      if (methods[item.key] && !documented.some((existing) => existing.key === item.key)) {
        documented.push(item);
      }
    }
    if (moduleId === 'expo-clipboard' && !documented.some((item) => item.key === clipboardSubscriptionMethod.key)) {
      documented.push(clipboardSubscriptionMethod);
    }
    return documented;
  }
  return moduleId === 'expo-print' ? items?.filter((item) => item.kind === 'call') : items;
}

export function findPublicItem(moduleId: string | undefined, id: string | undefined) {
  if (
    !moduleId ||
    !id ||
    !/^F-[23]\d-\d+$/.test(id) ||
    !Object.prototype.hasOwnProperty.call(catalogs, moduleId)
  )
    return undefined;
  return getPublicItems(moduleId)?.find((item) => item.id === id);
}

export function PublicCases({ moduleId }: { moduleId: string }) {
  const items = useMemo(() => getPublicItems(moduleId), [moduleId]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [limit, setLimit] = useState(30);
  const router = useRouter();
  function openItem(item: PublicItem) {
    const id = methodScenarios[moduleId]?.[item.key] ?? item.id;
    router.push({
      pathname: '/case/[id]',
      params: { id, module: moduleId, title: apiName(item) },
    });
  }
  const groups = useMemo(() => {
    const result = new Map<string, PublicItem[]>();
    if (!open) return result;
    for (const item of items ?? []) {
      const section = 'F-' + item.group + ' ' + groupTitles[item.group] + ' · ' + item.entry;
      if (
        query.trim() &&
        !(section + ' ' + item.id + ' ' + apiName(item))
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      )
        continue;
      if (!result.has(section)) result.set(section, []);
      result.get(section)!.push(item);
    }
    return result;
  }, [open, query, items]);
  if (!items?.length) return null;
  return (
    <View style={styles.container}>
      <Pressable
        style={styles.toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        testID={'apis-' + moduleId}
        onPress={() => setOpen(!open)}>
        <Text style={styles.action}>公开 API · {items.length} 项</Text>
        <Text style={styles.action}>{open ? '收起 −' : '展开 ＋'}</Text>
      </Pressable>
      {open && (
        <>
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setGroup('');
              setLimit(30);
            }}
            testID="api-search"
            placeholder="按接口名、属性或编号搜索"
            placeholderTextColor="#707986"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {groups.size === 0 && <Text style={styles.desc}>没有匹配项，请清空搜索或检查拼写。</Text>}
          {[...groups].map(([key, list]) => {
            const active = group === key || !!query.trim() || groups.size === 1;
            return (
              <View key={key}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: active }}
                  style={styles.heading}
                  onPress={() => {
                    setGroup(group === key ? '' : key);
                    setLimit(30);
                  }}>
                  <Text style={styles.group}>
                    {key}（{list.length}）
                  </Text>
                  <Text style={styles.action}>{active ? '−' : '＋'}</Text>
                </Pressable>
                {active &&
                  list.slice(0, limit).map((item) => (
                    <Pressable
                      key={item.id}
                      testID={moduleId + '-' + item.id}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
                      onPress={() => openItem(item)}>
                      <Text style={styles.title}>
                        {item.id} {apiName(item)}
                      </Text>
                      <Text numberOfLines={2} style={styles.desc}>
                        {item.deprecated ? '兼容接口 · ' : ''}
                        {item.sig || '装载组件，调整属性或触发事件，检查预览和回调。'}
                      </Text>
                    </Pressable>
                  ))}
                {active && list.length > limit && (
                  <Pressable onPress={() => setLimit((n) => n + 30)} style={styles.heading}>
                    <Text style={styles.action}>继续加载 · 剩余 {list.length - limit} 项</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  container: { gap: 8, marginBottom: 14 },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#E5F1FF',
  },
  input: { padding: 12, backgroundColor: '#FFF', borderRadius: 8, color: '#172136', fontSize: 15 },
  action: { fontSize: 15, fontWeight: '600', color: '#075AAB' },
  heading: { flexDirection: 'row', alignItems: 'center', padding: 8, gap: 8 },
  group: { flex: 1, fontWeight: '600', fontSize: 16, color: '#596477' },
  title: { fontSize: 15, color: '#222E40' },
  desc: { fontSize: 13, lineHeight: 18, color: '#626C7B', marginTop: 4 },
  cell: { backgroundColor: '#FFF', borderRadius: 8, padding: 12, marginTop: 8 },
  pressed: { opacity: 0.7 },
});
