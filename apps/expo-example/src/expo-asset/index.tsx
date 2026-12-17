import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoAssetSections } from './config';

export default function ModuleCases() {
  return <SectionedCaseList moduleId="expo-asset" sections={expoAssetSections} />;
}
