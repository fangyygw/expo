import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoCheckboxSections } from './config';

export default function ExpoCheckboxScreen() {
  return <SectionedCaseList moduleId="expo-checkbox" sections={expoCheckboxSections} />;
}
