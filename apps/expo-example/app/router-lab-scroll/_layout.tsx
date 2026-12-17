import { Tabs } from 'expo-router';

export default function ScrollTabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: '滚动样例' }} />
      <Tabs.Protected guard={false}>
        <Tabs.Screen name="hidden" options={{ title: '受保护测试页' }} />
      </Tabs.Protected>
    </Tabs>
  );
}
