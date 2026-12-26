import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoScreenOrientationSections } from './config';

export function ExpoScreenOrientation() {
  return (
    <SectionedCaseList
      moduleId="expo-screen-orientation"
      sections={expoScreenOrientationSections}
    />
  );
}

export default ExpoScreenOrientation;
