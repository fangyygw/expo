import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';

export default function RootLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#4046AE',
        tabBarInactiveTintColor: '#606786',
        tabBarLabelStyle: { fontSize: 13, fontWeight: '600' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: '首页',
          tabBarButtonTestID: 'tab-home',
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[styles.icon, { borderColor: color }, focused && { backgroundColor: color }]}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="about"
        options={{
          title: '关于',
          tabBarButtonTestID: 'tab-about',
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[
                styles.icon,
                styles.circle,
                { borderColor: color },
                focused && { backgroundColor: color },
              ]}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: { width: 18, height: 18, borderRadius: 5, borderWidth: 2 },
  circle: { borderRadius: 9 },
});
