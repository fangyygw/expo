import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoScreenCaptureSections } from './config';

export function ExpoScreenCapture() {
  return <SectionedCaseList moduleId="expo-screen-capture" sections={expoScreenCaptureSections} />;
}

export default ExpoScreenCapture;
