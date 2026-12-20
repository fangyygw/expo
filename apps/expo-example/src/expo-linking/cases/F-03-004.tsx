import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { CaseConditionError } from '../../registry';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-03-004']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];

    if (Platform.OS !== 'android') {
      entries.push(`[1] 当前平台: ${Platform.OS}（sendIntent 为 Android 专属 API）`);
      entries.push('[2] 实测调用 sendIntent("android.settings.APPLICATION_SETTINGS", []) 验证安全降级...');
      let caughtError: unknown = null;
      try {
        await API.sendIntent('android.settings.APPLICATION_SETTINGS', []);
      } catch (error) {
        caughtError = error;
      }

      if (!caughtError) {
        entries.push('[3] 异常: 非 Android 平台静默成功，未按预期抛出 UnavailabilityError！');
        setLogs(entries);
        throw new Error('sendIntent 在非 Android 平台上未抛出 UnavailabilityError。');
      }

      const code =
        typeof caughtError === 'object' && caughtError !== null && 'code' in caughtError
          ? String((caughtError as { code?: unknown }).code)
          : '';
      const message = caughtError instanceof Error ? caughtError.message : String(caughtError);
      const summary = code ? `${code}: ${message}` : message;

      entries.push(`[3] 安全捕获预期异常: ${summary}`);
      entries.push('[4] 结论: 平台限制不可鸿蒙化，行为与上游 iOS/Web 一致（未崩溃、未静默通过）。');
      setLogs(entries);

      throw new CaseConditionError(
        `不可鸿蒙化（Android 专属 API）：Linking.sendIntent 依赖 Android Intent，当前平台(${Platform.OS})无对应系统能力；实测已按上游预期安全抛出 ${summary}。鸿蒙端请使用 openURL / openSettings 或 expo-intent-launcher。`
      );
    }

    entries.push('[1] 当前平台: android，发送 android.settings.APPLICATION_SETTINGS Intent');
    await API.sendIntent('android.settings.APPLICATION_SETTINGS', []);
    entries.push('[2] sendIntent 调用完成，请目视确认系统应用管理设置页已打开后返回。');
    setLogs(entries);
    return '已发出 Android 应用管理设置 Intent，请人工核对系统页面。';
  }

  return (
    <LinkingCase spec={spec} execute={verify} manual={Platform.OS === 'android'}>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}
