import type { CaseSection } from '../validation/SectionedCaseList';

export type SecureStoreCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export const secureStoreCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '临时值写入、覆盖、读取和删除',
    desc: '写入固定中文样本与空字符串，核对覆盖写、同步/异步回读和删除后的空值。',
    action: '验证临时值往返',
    precondition: '使用带 expo-secure-store 原生模块的示例宿主；页面自动生成随机临时键并在结束后自动清理。',
    steps:
      '1. 点击「验证临时值往返」。\n2. 程序依次执行：异步写入「中文-42」→ 同步回读核对 → 覆盖写入空字符串 "" → 异步回读核对 → 删除键并验证返回 null。\n3. 观察 Result 区域的步骤日志，确认自动判定为 PASS。',
    expected: '同步读回「中文-42」，覆盖后读回空字符串 ""，删除后查询返回 null 且临时键已清理。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '访问控制常量与 keychainService 隔离',
    desc: '验证 7 个 KeychainAccessibilityConstant 常量导出值，以及不同 keychainService 命名空间互不冲突。',
    action: '校验常量与命名空间隔离',
    precondition: '已安装包含 expo-secure-store 原生模块的 HarmonyOS 示例应用。',
    steps:
      '1. 点击「校验常量与命名空间隔离」。\n2. 程序核对全部 7 个访问控制常量值（0~6），并在同一 key 下分别使用不同 keychainService 与 keychainAccessible 写入、互验读取并清理。\n3. 观察 Result 步骤日志，确认自动判定为 PASS。',
    expected:
      '7 个常量均为预期数值（0~6）；相同 key 在不同 keychainService 下互不覆盖，删除其中一个不影响另一个，结束后全部清理。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '参数校验与同步生物认证限制',
    desc: '验证非法 key/value 拦截、HarmonyOS 同步接口不支持生物认证弹窗，以及超长 Secret 的错误提示。',
    action: '运行边界与限制校验',
    precondition: '已安装包含 expo-secure-store 原生模块的 HarmonyOS 示例应用。',
    steps:
      '1. 点击「运行边界与限制校验」。\n2. 程序依次校验：非法 key（空串、含空格/@）、非法 value（非字符串）、同步接口传入 requireAuthentication: true 报错 ERR_SECURESTORE_ASYNC_REQUIRED、超过 1024 字节明文报错 ERR_SECURESTORE_VALUE_TOO_LARGE。\n3. 查看 Result 步骤日志，确认自动判定为 PASS。',
    expected: '各类非法参数与系统限制均返回明确错误码，无未捕获崩溃。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: 'iOS 特有 accessGroup 共享组选项',
    desc: '说明 options.accessGroup 为 iOS Keychain Access Group 平台特有选项，HarmonyOS 不适用。',
    action: '检查 accessGroup 选项',
    precondition: '在 HarmonyOS 设备上运行示例应用。',
    steps:
      '1. 点击「检查 accessGroup 选项」。\n2. 核对 Result 区域直接展示「条件不满足」以及平台差异与替代方案说明。',
    expected:
      '在 HarmonyOS 上进入「条件不满足」，明确说明 accessGroup 为 iOS 平台特有选项，应用内分组隔离请使用 keychainService。',
  },
  'F-11-001': {
    id: 'F-11-001',
    title: '生物认证保护',
    desc: '用系统生物认证写入并读取临时值（含省略 requireAuthentication 时的自动认证触发），并在结束后清理。',
    action: '运行认证读写',
    precondition:
      '真机已声明 ohos.permission.ACCESS_BIOMETRIC，已开启锁屏密码并录入满足 ATL3 安全级别的指纹或面容；若未录入将自动返回「条件不满足」。',
    steps:
      '1. 点击「运行认证读写」，按系统提示完成生物认证（写入与读取阶段会拉起标题为「验证示例安全存储」的认证弹窗）。\n2. 核对弹窗标题清晰且程序自动断言读回值与随机样本一致、删除后返回 null。\n3. 确认弹窗交互体验符合预期后完成人工审核（也可再次点击并在弹窗中点取消，确认报错且不会泄露数据）。',
    expected:
      '系统弹出自定义标题认证框；认证通过后两次读回值均与随机样本完全匹配，删除后为 null，取消则明确报错。',
  },
  'F-12-001': {
    id: 'F-12-001',
    title: 'isAvailableAsync',
    desc: '检查原生安全存储模块是否可用。',
    action: '读取安全存储能力',
    precondition: '使用包含 expo-secure-store 原生模块的示例宿主。',
    steps:
      '1. 点击「读取安全存储能力」。\n2. 查看 Result 日志中的返回值，确认自动判定为 PASS。',
    expected: '可用的 HarmonyOS / Android / iOS 宿主应返回 true。',
  },
  'F-12-002': {
    id: 'F-12-002',
    title: 'setItemAsync',
    desc: '异步写入中文样本并读回校验。',
    action: '异步写入中文样本',
    precondition: '使用带安全存储模块的示例宿主，页面自动生成临时键，样本为「中文-42」，结束后自动清理。',
    steps:
      '1. 点击「异步写入中文样本」。\n2. 查看 Result 中的写入与回读日志，确认自动判定为 PASS。',
    expected: '同一测试键异步写入后读回值与「中文-42」完全相同。',
  },
  'F-12-003': {
    id: 'F-12-003',
    title: 'getItemAsync',
    desc: '异步读取未写入的空键与已写入的临时键。',
    action: '异步读取临时键',
    precondition: '使用带安全存储模块的示例宿主，页面自动生成临时键，样本为「中文-42」，结束后自动清理。',
    steps:
      '1. 点击「异步读取临时键」。\n2. 查看 Result 中的读取前后对比日志，确认自动判定为 PASS。',
    expected: '写入前读取返回 null，写入后返回原始样本「中文-42」。',
  },
  'F-12-004': {
    id: 'F-12-004',
    title: 'deleteItemAsync',
    desc: '删除已写入的临时键与不存在的键，核对幂等性与空结果。',
    action: '删除临时键',
    precondition: '使用带安全存储模块的示例宿主，页面自动生成临时键，样本为「中文-42」。',
    steps:
      '1. 点击「删除临时键」。\n2. 查看 Result 中删除前读回、首次删除后读回 null、重复删除不报错的日志，确认自动判定为 PASS。',
    expected: '删除前可读回样本，删除后返回 null，重复删除不存在的键正常 resolve 不抛错。',
  },
  'F-12-005': {
    id: 'F-12-005',
    title: 'setItem',
    desc: '同步写入中文样本并异步读回同一测试键。',
    action: '同步写入中文样本',
    precondition: '使用带安全存储模块的示例宿主，普通同步写入不启用生物认证，结束后自动清理临时键。',
    steps:
      '1. 点击「同步写入中文样本」。\n2. 查看 Result 中的同步写入与异步回读日志，确认自动判定为 PASS。',
    expected: '同步写入无报错，异步读回结果与「中文-42」完全相同。',
  },
  'F-12-006': {
    id: 'F-12-006',
    title: 'getItem',
    desc: '同步读取未写入的空键与已写入的临时键。',
    action: '同步读取临时键',
    precondition: '使用带安全存储模块的示例宿主，普通同步读取不启用生物认证，结束后自动清理临时键。',
    steps:
      '1. 点击「同步读取临时键」。\n2. 查看 Result 中的写入前/后同步读取日志，确认自动判定为 PASS。',
    expected: '写入前同步读取返回 null，写入后同步读取返回原始样本「中文-42」。',
  },
  'F-12-007': {
    id: 'F-12-007',
    title: 'canUseBiometricAuthentication',
    desc: '同步查询当前设备是否满足强生物认证（ATL3）能力要求。',
    action: '读取生物认证能力',
    precondition: '使用 Android、iOS 或已适配的 HarmonyOS 宿主，可在系统设置中核对指纹/面容录入状态。',
    steps:
      '1. 点击「读取生物认证能力」。\n2. 查看 Result 日志返回的布尔值及说明，确认自动判定为 PASS。',
    expected: '返回布尔值：true 表示设备已录入满足安全等级的生物认证方式，false 表示未录入或硬件不支持。',
  },
} satisfies Record<string, SecureStoreCaseSpec>;

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 临时值往返',
    data: [secureStoreCases['F-01-001']],
  },
  {
    id: 'F-02',
    title: 'F-02 常量、隔离与边界校验',
    data: [secureStoreCases['F-02-001'], secureStoreCases['F-02-002']],
  },
  {
    id: 'F-03',
    title: 'F-03 平台特有选项说明',
    data: [secureStoreCases['F-03-001']],
  },
  {
    id: 'F-11',
    title: 'F-11 生物认证',
    data: [secureStoreCases['F-11-001']],
  },
  {
    id: 'F-12',
    title: 'F-12 公开方法',
    data: [
      secureStoreCases['F-12-001'],
      secureStoreCases['F-12-002'],
      secureStoreCases['F-12-003'],
      secureStoreCases['F-12-004'],
      secureStoreCases['F-12-005'],
      secureStoreCases['F-12-006'],
      secureStoreCases['F-12-007'],
    ],
  },
];

export const methodCases: Record<string, string> = {
  isAvailableAsync: 'F-12-001',
  setItemAsync: 'F-12-002',
  getItemAsync: 'F-12-003',
  deleteItemAsync: 'F-12-004',
  setItem: 'F-12-005',
  getItem: 'F-12-006',
  canUseBiometricAuthentication: 'F-12-007',
};
