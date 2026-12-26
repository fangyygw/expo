import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoSystemUISections } from './config';

export function ExpoSystemUI() {
  return <SectionedCaseList moduleId="expo-system-ui" sections={expoSystemUISections} />;
}

export default ExpoSystemUI;
