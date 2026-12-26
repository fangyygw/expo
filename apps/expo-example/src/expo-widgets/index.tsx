import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoWidgetsSections } from './config';

export default function ExpoWidgets() {
  return <SectionedCaseList moduleId="expo-widgets" sections={expoWidgetsSections} />;
}
