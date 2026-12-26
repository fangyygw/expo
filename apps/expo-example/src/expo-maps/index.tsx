import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoMapsSections } from './config';

export default function ExpoMaps() {
  return <SectionedCaseList moduleId="expo-maps" sections={expoMapsSections} />;
}
