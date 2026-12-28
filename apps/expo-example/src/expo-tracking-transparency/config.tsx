import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  isAvailable: 'F-01-001',
  PermissionStatus: 'F-01-001',
  getTrackingPermissionsAsync: 'F-01-001',
  requestTrackingPermissionsAsync: 'F-01-002',
  getAdvertisingId: 'F-01-002',
  useTrackingPermissions: 'F-01-003',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 跟踪授权与广告标识',
    data: [
      {
        id: 'F-01-001',
        title: '查询可用性与跟踪权限状态',
        desc: '校验 isAvailable()、PermissionStatus 与 getTrackingPermissionsAsync() 字段一致性。',
      },
      {
        id: 'F-01-002',
        title: '请求跟踪授权与读取广告标识',
        desc: '调用 requestTrackingPermissionsAsync() 并检查 getAdvertisingId() 返回值规范。',
      },
      {
        id: 'F-01-003',
        title: '验证 useTrackingPermissions Hook',
        desc: '挂载 Hook 并核对其状态与 getTrackingPermissionsAsync() 返回一致。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 原有接口断言',
    data: [
      {
        id: 'F-02-001',
        title: '跟踪权限查询断言',
        desc: '复测 getTrackingPermissionsAsync() 的授权字段一致性。',
      },
    ],
  },
];
