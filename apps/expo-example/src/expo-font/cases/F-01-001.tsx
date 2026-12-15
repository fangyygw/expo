import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, bundledFamily } from '../fixtures';

export function execute() {
  assertFontState(bundledFamily, true);
  return `${bundledFamily} 已出现在 getLoadedFonts() 中。`;
}

export default function BundledFontCase() {
  return <FontCase spec={fontCases['F-01-001']} execute={execute} />;
}
