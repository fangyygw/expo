import { SectionedCaseList } from '../validation/SectionedCaseList';
import { documentPickerSections } from './config';

export default function ModuleCases() {
  return <SectionedCaseList moduleId="expo-document-picker" sections={documentPickerSections} />;
}
