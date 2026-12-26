import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoKeepAwakeSections } from './config';

export function ExpoKeepAwake() {
  return <SectionedCaseList moduleId="expo-keep-awake" sections={expoKeepAwakeSections} />;
}

export default ExpoKeepAwake;
