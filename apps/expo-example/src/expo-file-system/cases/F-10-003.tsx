import * as Legacy from 'expo-file-system/legacy';
import { Platform } from 'react-native';

import { CaseConditionError } from '../../registry';
import { check, FileApiCase, shortUri } from '../FileCaseLayout';

const expected =
  'Android 验证 getContentUriAsync / StorageAccessFramework.getUriForDirectoryInRoot / deleteLegacyDocumentDirectoryAndroid；HarmonyOS / iOS 进入「条件不满足」并说明 Android SAF 与 iOS Config Plugin 平台差异。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Android SAF、contentUri 与插件平台说明"
      actionLabel="检查平台专属接口"
      precondition="本用例涉及 Android 专属 API（StorageAccessFramework、getContentUriAsync、deleteLegacyDocumentDirectoryAndroid）与 iOS 专属 Config Plugin 属性说明。"
      steps={[
        '1. 点击「检查平台专属接口」。',
        '2. 在 HarmonyOS / iOS 上核对 Result 进入「条件不满足」，并清晰列出 Android 专属 API 与 iOS 专属插件选项（supportsOpeningDocumentsInPlace / enableFileSharing）及 HarmonyOS 对应能力（ohos.permission.INTERNET）。',
        '3. 在 Android 上核对 getContentUriAsync 与 SAF 根目录 URI 生成。',
      ]}
      expected={expected}
      verify={async (log) => {
        if (Platform.OS !== 'android') {
          throw new CaseConditionError(
            `StorageAccessFramework.*、getContentUriAsync、deleteLegacyDocumentDirectoryAndroid 为 Android 平台特有（@platform android，依赖 Android SAF / content:// URI）；当前平台 ${Platform.OS} 不适用。另：Config Plugin 的 supportsOpeningDocumentsInPlace / enableFileSharing 为 iOS 专属，HarmonyOS 侧由插件注入 ohos.permission.INTERNET。`
          );
        }
        const safUri = Legacy.StorageAccessFramework.getUriForDirectoryInRoot('Download');
        log(`SAF Download URI: ${shortUri(safUri)}`);
        check(safUri.startsWith('content://'), `SAF URI 应为 content://，实际 ${safUri}`);

        const testPath = `${Legacy.cacheDirectory}expo-example-content-uri-${Date.now()}.txt`;
        await Legacy.writeAsStringAsync(testPath, 'android-content-uri');
        try {
          const contentUri = await Legacy.getContentUriAsync(testPath);
          log(`getContentUriAsync => ${shortUri(contentUri)}`);
          check(contentUri.startsWith('content://'), `contentUri 异常: ${contentUri}`);
        } finally {
          await Legacy.deleteAsync(testPath, { idempotent: true });
        }

        await Legacy.deleteLegacyDocumentDirectoryAndroid();
        log('deleteLegacyDocumentDirectoryAndroid() 执行成功');
        return 'Android SAF URI、getContentUriAsync 与 deleteLegacyDocumentDirectoryAndroid 校验通过。';
      }}
    />
  );
}
