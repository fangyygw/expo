import { SectionedCaseList } from '../validation/SectionedCaseList';
import { sections } from './config';

export default function ModuleCases() {
  return <SectionedCaseList moduleId="expo-dev-menu-interface" sections={sections} />;
}
