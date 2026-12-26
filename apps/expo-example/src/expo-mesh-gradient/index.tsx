import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoMeshGradientSections } from './config';

export default function ExpoMeshGradient() {
  return <SectionedCaseList moduleId="expo-mesh-gradient" sections={expoMeshGradientSections} />;
}
