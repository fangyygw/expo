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
      '1. 点击「验证临时值往返」。\n2. 程序依次执行：异步写入含中文/引号/反斜杠/emoji 样本 → 同步回读核对 → 同步覆盖写入新值 → 异步回读核对 → 覆盖写入空字符串 "" → 异步回读核对 → 删除键并验证返回 null。\n3. 观察 Result 区域的步骤日志，确认自动判定为 PASS。',
    expected: '特殊字符与 4 字节 emoji 往返一致，同步覆盖生效，覆盖空串读回 ""，删除后返回 null 且临时键已清理。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '访问控制常量与 keychainService 隔离',
    desc: '验证 7 个 KeychainAccessibilityConstant 常量导出值，以及不同 keychainService 命名空间互不冲突。',
    action: '校验常量与命名空间隔离',
    precondition: '在包含 expo-secure-store 的原生示例应用中运行。',
    steps:
      '1. 点击「校验常量与命名空间隔离」。\n2. 向两个 keychainService 写入相同键并分别读回。iOS 和鸿蒙同时核对 7 个访问控制常量。\n3. 检查删除后剩余服务的值及清理结果。',
    expected:
      '相同键在不同服务下互不覆盖，删除只影响指定的服务。支持访问控制的平台同时核对 0 至 6 的常量值。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '参数校验、长值存储与平台限制',
    desc: '验证异步/同步接口的非法 key/value 拦截；iOS / Android 验证 1200 字节往返，HarmonyOS 验证同步生物认证限制与 1024 字节上限。',
    action: '运行边界与限制校验',
    precondition: '已安装包含 expo-secure-store 原生模块的示例应用（支持 iOS / Android / HarmonyOS）。',
    steps:
      '1. 点击「运行边界与限制校验」。\n2. 程序依次在异步与同步 API 上校验非法 key（""、"bad key"、"key@1"）及非字符串 value。\n3. iOS / Android：写入并回读 1200 字节字符串，确认删除后为 null。\n4. HarmonyOS：验证同步接口传入 requireAuthentication: true 报错 ERR_SECURESTORE_ASYNC_REQUIRED，超过 1024 字节报错 ERR_SECURESTORE_VALUE_TOO_LARGE。\n5. 查看 Result 步骤日志，确认自动判定为 PASS。',
    expected:
      '三端均在 JS 层拦截非法参数并无未捕获崩溃；iOS / Android 完成 1200 字节往返并清理，HarmonyOS 正确返回同步认证与 1024 字节上限错误码。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: 'iOS 特有 accessGroup 共享组选项',
    desc: '在 iOS 上使用 options.accessGroup 执行真实读写删往返（缺少共享组签名能力时返回条件不满足）；在 Android / HarmonyOS 上返回条件不满足。',
    action: '验证 accessGroup 选项',
    precondition:
      'iOS 需在签名配置与 Entitlements 中启用 Keychain Sharing（com.hoperun.expo.example.shared），未启用时将返回「条件不满足」；Android / HarmonyOS 不适用此选项。',
    steps:
      '1. 点击「验证 accessGroup 选项」。\n2. iOS：执行带 accessGroup 的 setItemAsync -> getItemAsync -> deleteItemAsync 往返并核对清理结果（若缺少 entitlement -34018，则展示「条件不满足」）。\n3. Android / HarmonyOS：核对 Result 明确展示「条件不满足」及替代方案（keychainService）。',
    expected:
      'iOS 上完成往返并断言删除后为 null（或缺少 entitlement 时进入「条件不满足」）；Android / HarmonyOS 上进入「条件不满足」。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: '生物认证保护',
    desc: '用系统生物认证写入并读取临时值（含省略 requireAuthentication 时的自动认证触发），并在结束后清理。',
    action: '运行认证读写',
    precondition:
      '真机需已配置对应生物认证权限（iOS: NSFaceIDUsageDescription，Android: USE_BIOMETRIC，HarmonyOS: ohos.permission.ACCESS_BIOMETRIC），已开启锁屏密码并录入满足安全级别要求的指纹或面容；若未录入将自动返回「条件不满足」。',
    steps:
      '1. 点击「运行认证读写」，按系统提示完成生物认证（写入与读取阶段会拉起标题为「验证示例安全存储」的认证弹窗）。\n2. 核对弹窗标题清晰且程序自动断言读回值与随机样本一致、删除后返回 null。\n3. 确认自动判定为 PASS（也可再次点击并在弹窗中点取消或超时，确认展示「条件不满足」且不会泄露数据）。',
    expected:
      '系统弹出自定义标题认证框；认证通过后两次读回值均与随机样本完全匹配，删除后为 null，取消或超时则展示「条件不满足」。',
  },
  'F-05-001': {
    id: 'F-05-001',
    title: 'isAvailableAsync',
    desc: '检查原生安全存储模块是否可用。',
    action: '读取安全存储能力',
    precondition: '使用包含 expo-secure-store 原生模块的示例宿主。',
    steps:
      '1. 点击「读取安全存储能力」。\n2. 查看 Result 日志中的返回值，确认自动判定为 PASS。',
    expected: '可用的 HarmonyOS / Android / iOS 宿主应返回 true。',
  },
  'F-05-002': {
    id: 'F-05-002',
    title: 'setItemAsync',
    desc: '异步写入中文样本并读回校验。',
    action: '异步写入中文样本',
    precondition: '使用带安全存储模块的示例宿主，页面自动生成临时键，样本为「中文-42」，结束后自动清理。',
    steps:
      '1. 点击「异步写入中文样本」。\n2. 查看 Result 中的写入与回读日志，确认自动判定为 PASS。',
    expected: '同一测试键异步写入后读回值与「中文-42」完全相同。',
  },
  'F-05-003': {
    id: 'F-05-003',
    title: 'getItemAsync',
    desc: '异步读取未写入的空键与已写入的临时键。',
    action: '异步读取临时键',
    precondition: '使用带安全存储模块的示例宿主，页面自动生成临时键，样本为「中文-42」，结束后自动清理。',
    steps:
      '1. 点击「异步读取临时键」。\n2. 查看 Result 中的读取前后对比日志，确认自动判定为 PASS。',
    expected: '写入前读取返回 null，写入后返回原始样本「中文-42」。',
  },
  'F-05-004': {
    id: 'F-05-004',
    title: 'deleteItemAsync',
    desc: '删除已写入的临时键与不存在的键，核对幂等性与空结果。',
    action: '删除临时键',
    precondition: '使用带安全存储模块的示例宿主，页面自动生成临时键，样本为「中文-42」。',
    steps:
      '1. 点击「删除临时键」。\n2. 查看 Result 中删除前读回、首次删除后读回 null、重复删除不报错的日志，确认自动判定为 PASS。',
    expected: '删除前可读回样本，删除后返回 null，重复删除不存在的键正常 resolve 不抛错。',
  },
  'F-05-005': {
    id: 'F-05-005',
    title: 'setItem',
    desc: '同步写入中文样本并异步读回同一测试键。',
    action: '同步写入中文样本',
    precondition: '使用带安全存储模块的示例宿主，普通同步写入不启用生物认证，结束后自动清理临时键。',
    steps:
      '1. 点击「同步写入中文样本」。\n2. 查看 Result 中的同步写入与异步回读日志，确认自动判定为 PASS。',
    expected: '同步写入无报错，异步读回结果与「中文-42」完全相同。',
  },
  'F-05-006': {
    id: 'F-05-006',
    title: 'getItem',
    desc: '同步读取未写入的空键与已写入的临时键。',
    action: '同步读取临时键',
    precondition: '使用带安全存储模块的示例宿主，普通同步读取不启用生物认证，结束后自动清理临时键。',
    steps:
      '1. 点击「同步读取临时键」。\n2. 查看 Result 中的写入前/后同步读取日志，确认自动判定为 PASS。',
    expected: '写入前同步读取返回 null，写入后同步读取返回原始样本「中文-42」。',
  },
  'F-05-007': {
    id: 'F-05-007',
    title: 'canUseBiometricAuthentication',
    desc: '同步查询当前设备是否满足强生物认证能力要求。',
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
    id: 'F-04',
    title: 'F-04 生物认证',
    data: [secureStoreCases['F-04-001']],
  },
  {
    id: 'F-05',
    title: 'F-05 公开方法',
    data: [
      secureStoreCases['F-05-001'],
      secureStoreCases['F-05-002'],
      secureStoreCases['F-05-003'],
      secureStoreCases['F-05-004'],
      secureStoreCases['F-05-005'],
      secureStoreCases['F-05-006'],
      secureStoreCases['F-05-007'],
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  isAvailableAsync: 'F-05-001',
  setItemAsync: 'F-05-002',
  getItemAsync: 'F-05-003',
  deleteItemAsync: 'F-05-004',
  setItem: 'F-05-005',
  getItem: 'F-05-006',
  canUseBiometricAuthentication: 'F-05-007',
  AFTER_FIRST_UNLOCK: 'F-02-001',
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'F-02-001',
  ALWAYS: 'F-02-001',
  WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: 'F-02-001',
  ALWAYS_THIS_DEVICE_ONLY: 'F-02-001',
  WHEN_UNLOCKED: 'F-02-001',
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'F-02-001',
};
