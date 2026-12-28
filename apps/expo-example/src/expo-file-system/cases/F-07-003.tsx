import { Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { CaseConditionError } from '../../registry';
import { check, FileApiCase } from '../FileCaseLayout';

const expected =
  'iOS 返回 App Group 容器映射对象；HarmonyOS / Android / Web 进入「条件不满足」并说明该 API 为 iOS 平台特有。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Paths.appleSharedContainers"
      actionLabel="检查 App Group 容器"
      precondition="仅 iOS 支持 App Group 共享容器；在 HarmonyOS / Android 上预期提示条件不满足。"
      steps={[
        '1. 点击「检查 App Group 容器」，读取 Paths.appleSharedContainers。',
        '2. 在 HarmonyOS / Android 上核对 Result 进入「条件不满足」并显示平台差异说明。',
        '3. 在 iOS 上核对返回值为键值对对象。',
      ]}
      expected={expected}
      verify={(log) => {
        if (Platform.OS !== 'ios') {
          throw new CaseConditionError(
            `Paths.appleSharedContainers 为 iOS 平台特有（@platform ios，App Group 共享容器），当前平台 ${Platform.OS} 不适用；跨平台请使用 Paths.document / Paths.cache。`
          );
        }
        const containers = Paths.appleSharedContainers;
        const keys = Object.keys(containers);
        log(`appleSharedContainers keys (${keys.length}): ${keys.join(', ') || '(空)'}`);
        check(typeof containers === 'object' && containers !== null, 'appleSharedContainers 应为对象');
        return `返回 ${keys.length} 个 iOS App Group 容器。`;
      }}
    />
  );
}
