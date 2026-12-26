import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoHapticsSections } from './config';

export function ExpoHaptics() {
  return <SectionedCaseList moduleId="expo-haptics" sections={expoHapticsSections} />;
}

export default ExpoHaptics;
