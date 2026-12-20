import * as Font from 'expo-font';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, expectFontError } from '../fixtures';

async function expectSourceRejection(run: () => Promise<unknown>, expected: string) {
  if (String(Platform.OS) === 'harmony') {
    return expectFontError(run, expected);
  }
  try {
    await run();
  } catch (error) {
    const actual = (error as { code?: string } | null)?.code;
    return actual ?? String(error);
  }
  throw new Error(`预期加载被拒绝（${expected}），调用却成功。`);
}

export async function execute() {
  const emptyFamily = 'ExpoExampleEmptyFile';
  const missingFamily = 'ExpoExampleMissingFile';
  const dirFamily = 'ExpoExampleDirPath';
  const file = new File(Paths.cache, 'expo-example-font-empty.ttf');
  const missingFile = new File(Paths.cache, 'expo-example-font-missing.ttf');
  file.create({ overwrite: true });
  if (missingFile.exists) {
    missingFile.delete();
  }
  try {
    const emptyCode = await expectSourceRejection(
      () => Font.loadAsync(emptyFamily, { uri: file.uri }),
      'ERR_FONT_SOURCE'
    );
    assertFontState(emptyFamily, false);

    if (String(Platform.OS) === 'harmony') {
      const dirCode = await expectSourceRejection(
        () => Font.loadAsync(dirFamily, { uri: Paths.cache.uri }),
        'ERR_FONT_SOURCE'
      );
      assertFontState(dirFamily, false);

      return `空文件=${emptyCode}，目录路径=${dirCode}，均未注册。`;
    }

    const missingCode = await expectSourceRejection(
      () => Font.loadAsync(missingFamily, { uri: missingFile.uri }),
      'ERR_FONT_SOURCE'
    );
    assertFontState(missingFamily, false);

    if (Platform.OS === 'ios') {
      const dirCode = await expectSourceRejection(
        () => Font.loadAsync(dirFamily, { uri: Paths.cache.uri }),
        'ERR_FONT_SOURCE'
      );
      assertFontState(dirFamily, false);

      return `空文件=${emptyCode}，缺失路径=${missingCode}，目录路径=${dirCode}，均未注册。`;
    }

    return `空文件=${emptyCode}，缺失路径=${missingCode}，均未注册。`;
  } finally {
    file.delete();
  }
}

export default function EmptyFontCase() {
  return <FontCase spec={fontCases['F-02-002']} execute={execute} />;
}
