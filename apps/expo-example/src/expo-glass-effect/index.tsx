import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoGlassEffectSections } from './config';

export default function ExpoGlassEffect() {
  return <SectionedCaseList moduleId="expo-glass-effect" sections={expoGlassEffectSections} />;
}
