import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  AppOwnership: 'F-01-003',
  ExecutionEnvironment: 'F-01-003',
  UserInterfaceIdiom: 'F-01-003',
  default: 'F-01-001',
  'default.getWebViewUserAgentAsync': 'F-01-002',
  'default.appOwnership': 'F-01-003',
  'default.debugMode': 'F-01-003',
  'default.deviceName': 'F-02-001',
  'default.deviceYearClass': 'F-01-003',
  'default.easConfig': 'F-01-003',
  'default.executionEnvironment': 'F-01-003',
  'default.experienceUrl': 'F-01-003',
  'default.expoConfig': 'F-01-001',
  'default.expoGoConfig': 'F-01-003',
  'default.expoRuntimeVersion': 'F-01-003',
  'default.expoVersion': 'F-01-003',
  'default.intentUri': 'F-01-003',
  'default.isDetached': 'F-01-003',
  'default.isHeadless': 'F-01-003',
  'default.linkingUri': 'F-01-003',
  'default.manifest2': 'F-01-003',
  'default.platform': 'F-03-001',
  'default.sessionId': 'F-01-001',
  'default.statusBarHeight': 'F-02-001',
  'default.systemFonts': 'F-02-001',
  'default.systemVersion': 'F-02-001',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 配置与运行环境',
    data: [
      {
        id: 'F-01-001',
        title: '读取应用配置',
        desc: '核对内置应用 slug 和会话标识是否存在。',
      },
      {
        id: 'F-01-002',
        title: '读取 WebView UA',
        desc: '查看设备返回的 User-Agent 状态和长度。',
      },
      {
        id: 'F-01-003',
        title: '运行环境标识与枚举',
        desc: '校验三个枚举、executionEnvironment、debugMode、isHeadless 及清单派生字段。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 设备与系统信息',
    data: [
      {
        id: 'F-02-001',
        title: '设备名、系统版本、状态栏与字体',
        desc: '读取 deviceName、systemVersion、statusBarHeight（色条对比）与 systemFonts（字体预览）。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 平台清单',
    data: [
      {
        id: 'F-03-001',
        title: 'platform.harmony',
        desc: '校验 bundleName/versionName/versionCode/osFullName 并与 app.json 比对。',
      },
      {
        id: 'F-03-002',
        title: 'platform.ios（iOS 特有）',
        desc: 'iOS 上校验 platform.ios 字段；其他平台条件不满足。',
      },
      {
        id: 'F-03-003',
        title: 'platform.android（Android 特有）',
        desc: 'Android 上校验 platform.android 字段；其他平台条件不满足。',
      },
    ],
  },
];
