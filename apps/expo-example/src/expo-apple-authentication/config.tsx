import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 能力检测、枚举与本地姓名格式化',
    data: [
      {
        id: 'F-01-001',
        title: '检测 Apple 登录可用性与公开枚举常量',
        desc: '校验 6 组公开枚举及 isAvailableAsync() 与平台预期一致（iOS true，其他平台 false）。',
      },
      {
        id: 'F-01-002',
        title: '格式化 Apple 姓名对象 formatFullName',
        desc: 'iOS 执行 default/short/long 格式化断言；Android/HarmonyOS 核对 UnavailabilityError。',
      },
      {
        id: 'F-01-003',
        title: '凭据吊销监听 addRevokeListener 与原生登录按钮渲染',
        desc: 'iOS 验证事件订阅与 AppleAuthenticationButton 渲染；其他平台报条件不满足。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 凭据状态查询与交互式登录流程',
    data: [
      {
        id: 'F-02-001',
        title: '查询用户凭据状态 getCredentialStateAsync',
        desc: 'iOS 真机查询凭据状态（模拟器受系统限制提示条件不满足）；其他平台核对 UnavailabilityError。',
      },
      {
        id: 'F-02-002',
        title: 'Apple 登录、刷新与登出交互契约',
        desc: 'iOS 默认受保护不弹出阻塞面板，需手动开启开关触发；其他平台核对 UnavailabilityError。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  isAvailableAsync: 'F-01-001',
  AppleAuthenticationButtonStyle: 'F-01-001',
  AppleAuthenticationButtonType: 'F-01-001',
  AppleAuthenticationCredentialState: 'F-01-001',
  AppleAuthenticationOperation: 'F-01-001',
  AppleAuthenticationScope: 'F-01-001',
  AppleAuthenticationUserDetectionStatus: 'F-01-001',
  formatFullName: 'F-01-002',
  addRevokeListener: 'F-01-003',
  AppleAuthenticationButton: 'F-01-003',
  getCredentialStateAsync: 'F-02-001',
  signInAsync: 'F-02-002',
  refreshAsync: 'F-02-002',
  signOutAsync: 'F-02-002',
};
