import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  BrightnessMode: 'F-01-005',
  PermissionStatus: 'F-02-001',
  getBrightnessAsync: 'F-01-001',
  getPermissionsAsync: 'F-01-002',
  setBrightnessAsync: 'F-01-003',
  getSystemBrightnessAsync: 'F-01-004',
  getSystemBrightnessModeAsync: 'F-01-005',
  isUsingSystemBrightnessAsync: 'F-01-006',
  restoreSystemBrightnessAsync: 'F-01-007',
  setSystemBrightnessAsync: 'F-01-008',
  setSystemBrightnessModeAsync: 'F-01-009',
  isAvailableAsync: 'F-02-001',
  requestPermissionsAsync: 'F-02-002',
  usePermissions: 'F-02-003',
  addBrightnessListener: 'F-03-001',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 亮度读写',
    data: [
      {
        id: 'F-01-001',
        title: '读取当前窗口亮度',
        desc: '读取当前窗口亮度，手动改变亮度后再读一次并比较。',
      },
      {
        id: 'F-01-002',
        title: '查询系统亮度写入权限',
        desc: '查询应用能否写入系统亮度，核对授权状态和请求能力。',
      },
      {
        id: 'F-01-003',
        title: '临时提高或降低窗口亮度',
        desc: '临时改变本窗口的亮度，核对读回值并确认自动恢复。',
      },
      {
        id: 'F-01-004',
        title: '读取系统亮度',
        desc: '调整系统亮度前后各读取一次，比较 0–1 范围内的数值。',
      },
      {
        id: 'F-01-005',
        title: '读取系统亮度模式',
        desc: '切换系统的自动亮度设置，回来核对当前模式。',
      },
      {
        id: 'F-01-006',
        title: '检查窗口是否跟随系统',
        desc: '先设定窗口亮度再移除覆盖，观察跟随系统的状态变化。',
      },
      {
        id: 'F-01-007',
        title: '恢复窗口跟随系统',
        desc: '在窗口已有亮度覆盖时执行恢复，核对是否重新跟随系统。',
      },
      {
        id: 'F-01-008',
        title: '写入并恢复系统亮度',
        desc: '在已授权设备上暂写系统亮度，核对读回值和恢复结果。',
      },
      {
        id: 'F-01-009',
        title: '写入并恢复系统亮度模式',
        desc: '在已授权设备上暂切换自动或手动模式，核对读回值和恢复结果。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 权限与可用性',
    data: [
      {
        id: 'F-02-001',
        title: '检查亮度能力',
        desc: '查询设备是否提供亮度控制能力，查看可用状态。',
      },
      {
        id: 'F-02-002',
        title: '请求系统亮度写入权限',
        desc: '发起系统亮度权限请求，观察系统提示和实际授权状态。',
      },
      {
        id: 'F-02-003',
        title: '亮度权限 Hook',
        desc: '通过 Hook 查询或请求亮度权限，观察页面状态是否更新。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 亮度事件',
    data: [
      {
        id: 'F-03-001',
        title: '订阅亮度变化',
        desc: '在 iOS 上订阅后调节系统亮度，观察是否收到对应数值。',
      },
    ],
  },
];
