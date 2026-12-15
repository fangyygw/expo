import { TopTabs } from 'expo-router/js-top-tabs';
export default function Layout() {
  return (
    <TopTabs
      initialRouteName="index"
      backBehavior="initialRoute"
      screenOptions={{ tabBarActiveTintColor: '#1457c3' }}>
      <TopTabs.Screen name="index" options={{ title: '计数' }} />
      <TopTabs.Screen name="path" options={{ title: '路径' }} />
    </TopTabs>
  );
}
