import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoImageSections } from './config';

export function ExpoImage() {
  return <SectionedCaseList moduleId="expo-image" sections={expoImageSections} />;
}
