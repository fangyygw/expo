import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoLivePhotoSections } from './config';

export default function ExpoLivePhoto() {
  return <SectionedCaseList moduleId="expo-live-photo" sections={expoLivePhotoSections} />;
}
