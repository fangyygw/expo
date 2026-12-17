import { AppMetricsRoot } from 'expo-app-metrics';
import { Text } from 'react-native';

function Sample({ label, onReady }: { label: string; onReady: (label: string) => void }) {
  return <Text onLayout={() => onReady(label)}>{label}</Text>;
}

export const WrappedMetricsSample = AppMetricsRoot.wrap(Sample);
