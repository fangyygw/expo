import * as Font from 'expo-font';
import { File, Paths } from 'expo-file-system';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, expectFontError } from '../fixtures';

export async function execute() {
  const family = 'ExpoExampleEmptyFile';
  const file = new File(Paths.cache, 'expo-example-font-empty.ttf');
  file.create({ overwrite: true });
  try {
    const code = await expectFontError(() => Font.loadAsync(family, { uri: file.uri }), 'ERR_FONT_SOURCE');
    assertFontState(family, false);
    return code;
  } finally {
    file.delete();
  }
}

export default function EmptyFontCase() {
  return <FontCase spec={fontCases['F-02-002']} execute={execute} />;
}
