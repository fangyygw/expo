import { useState } from 'react';
import { Platform } from 'react-native';
import * as API from 'expo-linking';

import { CaseConditionError } from '../../registry';
import { LinkingCase, StepLogBox } from '../LinkingCase';
import { linkingCases } from '../config';

const spec = linkingCases['F-03-003']!;

export default function TestCase() {
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];

    if (Platform.OS === 'web') {
      let errInfo = '';
      try {
        await API.openSettings();
      } catch (error) {
        errInfo = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      }
      entries.push(`[1] 当前平台: web`);
      entries.push(`[2] 实际调用 openSettings() 捕获: ${errInfo || '未抛出异常'}`);
      setLogs(entries);
      throw new CaseConditionError(
        `Web 浏览器没有系统应用详情设置页，预期不可用（实测已安全抛出: ${errInfo || '无'}）。`
      );
    }

    entries.push(`[1] 当前平台: ${Platform.OS}，调用 Linking.openSettings()`);
    await API.openSettings();
    entries.push('[2] 原生 openSettings() 调用成功返回（无异常）');
    entries.push('[3] 人工核对要点: 确认系统已显示当前应用（expo-example）的应用信息/设置页，返回后判定。');
    setLogs(entries);
    return 'openSettings() 调用无报错，已发起跳转至当前应用系统设置页，请目视确认。';
  }

  return (
    <LinkingCase spec={spec} execute={verify} manual>
      <StepLogBox lines={logs} />
    </LinkingCase>
  );
}
