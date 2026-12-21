import { Blob as ExpoBlob } from 'expo-blob';
import * as API from 'expo-file-system';
import { Platform } from 'react-native';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '切片读取为 bc，大小为 2 字节且内容类型正确。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.slice"
      actionLabel="File.slice"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.slice」，页面对 abc 取字节区间 [1, 3)，再读取切片文本。',
        '2. 查看日志中切片的 size / type / text。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-15-008', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          const useExpoBlobPolyfill = String(Platform.OS) !== 'harmony';
          const prevBlob = globalThis.Blob;
          let fragment: Blob;
          let value: string;
          if (useExpoBlobPolyfill) {
            log('Android/iOS 使用 expo-blob 的 WinterCG Blob 执行 File.slice');
            globalThis.Blob = ExpoBlob as unknown as typeof Blob;
          }
          try {
            fragment = file.slice(1, 3, 'text/plain');
            value = await fragment.text();
          } finally {
            if (useExpoBlobPolyfill) {
              globalThis.Blob = prevBlob;
            }
          }
          log(`slice(1, 3, 'text/plain') → size=${fragment.size}，type=${fragment.type}，text=${value}`);
          check(value === 'bc' && fragment.size === 2 && fragment.type === 'text/plain', '切片应为 bc、2 字节、text/plain');
          return expected;
        })
      }
    />
  );
}
