import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoGLSections } from './config';

export default function ExpoGL() {
  return <SectionedCaseList moduleId="expo-gl" sections={expoGLSections} />;
}
