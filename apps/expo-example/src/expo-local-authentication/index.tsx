import { SectionedCaseList } from '../validation/SectionedCaseList';
import { expoLocalAuthSections } from './config';

export function ExpoLocalAuthenticationDemo() {
  return <SectionedCaseList moduleId="expo-local-authentication" sections={expoLocalAuthSections} />;
}

export default ExpoLocalAuthenticationDemo;
