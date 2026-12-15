import { registerRootComponent } from 'expo';
import { useBatteryLevel } from 'expo-battery';
import { Text } from 'react-native';

function Battery() {
  const level = useBatteryLevel();
  return (
    <Text style={{ padding: 48 }}>电量 {level < 0 ? '未知' : Math.round(level * 100) + '%'}</Text>
  );
}
registerRootComponent(Battery);
