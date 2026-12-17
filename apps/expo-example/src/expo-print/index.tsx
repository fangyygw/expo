import { SectionedCaseList } from '../validation/SectionedCaseList';
import { printSections } from './config';

export default function ModuleCases() {
  return <SectionedCaseList moduleId="expo-print" sections={printSections} />;
}
