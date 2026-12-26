import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoImageLoaderSections } from './config';

export default function ExpoImageLoader() {
  return <SectionedCaseList moduleId="expo-image-loader" sections={expoImageLoaderSections} />;
}
