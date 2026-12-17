import { SectionedCaseList } from '../validation/SectionedCaseList';
import { sections } from './config';

export default function ModuleCases() {
  return <SectionedCaseList moduleId="expo-standard-web-crypto" sections={sections} />;
}
