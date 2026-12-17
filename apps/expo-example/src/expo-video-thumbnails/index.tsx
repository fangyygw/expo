import { SectionedCaseList } from '../validation/SectionedCaseList';
import { videoThumbnailSections } from './config';

export default function ModuleCases() {
  return <SectionedCaseList moduleId="expo-video-thumbnails" sections={videoThumbnailSections} />;
}
