export type LocalAuthCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type LocalAuthSection = {
  id: string;
  title: string;
  data: LocalAuthCaseSpec[];
};

export const localAuthCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '模块导出与枚举常量校验',
    desc: '验证全部公开 API 函数及 AuthenticationType / SecurityLevel 枚举值与上游 SDK 57 一致。',
    action: '检查模块导出与枚举',
    steps:
      '1. 点击「检查模块导出与枚举」。\n2. 查看 Result 区域的检查日志，确认全部 6 个函数及 2 组枚举值核对无误且自动判定为 PASS。',
    expected:
      'hasHardwareAsync、supportedAuthenticationTypesAsync、isEnrolledAsync、getEnrolledLevelAsync、authenticateAsync、cancelAuthenticate 均为函数，且 AuthenticationType (1/2/3) 与 SecurityLevel (0/1/2/3) 枚举完整一致。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '生物识别硬件与支持类型检测',
    desc: '调用 hasHardwareAsync 与 supportedAuthenticationTypesAsync 核对设备能力与一致性。',
    action: '检测生物识别硬件',
    steps:
      '1. 点击「检测生物识别硬件」。\n2. 观察日志中返回的 hasHardware 布尔值与 supportedTypes 数组，核对 Result 自动判定为 PASS。',
    expected:
      'hasHardwareAsync 返回 boolean，supportedAuthenticationTypesAsync 返回合法的 AuthenticationType 枚举数组，且两者逻辑一致（hasHardware === (supportedTypes.length > 0)）。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '录入状态与安全等级检测',
    desc: '调用 isEnrolledAsync 与 getEnrolledLevelAsync 核对设备生物识别/锁屏密码录入级别。',
    action: '检测录入状态与安全等级',
    steps:
      '1. 点击「检测录入状态与安全等级」。\n2. 查看日志中的 isEnrolled 与 SecurityLevel 等级说明，核对 Result 自动判定为 PASS。',
    expected:
      'isEnrolledAsync 返回 boolean，getEnrolledLevelAsync 返回合法的 SecurityLevel（NONE=0 / SECRET=1 / BIOMETRIC_WEAK=2 / BIOMETRIC_STRONG=3），且已录入生物识别时安全等级 >= 2。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '发起本地身份认证弹窗',
    desc: '调用 authenticateAsync 拉起系统生物识别/锁屏密码认证弹窗并核对返回结果结构。',
    action: '发起身份认证',
    precondition:
      '真机需已配置对应生物识别权限（iOS: NSFaceIDUsageDescription，Android: USE_BIOMETRIC，HarmonyOS: ohos.permission.ACCESS_BIOMETRIC）；若设备未录入人脸/指纹/锁屏密码，将返回 not_enrolled。',
    steps:
      '1. 可先选择是否开启「禁用设备密码回退」或「强生物识别(strong)」（注：biometricsSecurityLevel 仅在 Android / HarmonyOS 生效，iOS 忽略）。\n2. 点击「发起身份认证」，在弹出的系统验证框中完成验证或点击取消（注：HarmonyOS 系统认证控件不支持自定义 cancelLabel 文案）。\n3. 观察日志中的 LocalAuthenticationResult（success / error）并在弹窗体验符合预期后进行人工审核。',
    expected:
      '系统弹出带有自定义标题的身份认证窗口；验证通过返回 { success: true }，用户取消返回 { success: false, error: "user_cancel" }，未录入返回 { success: false, error: "not_enrolled" }。HarmonyOS 控件取消按钮文案为系统固定文案（系统限制），开启 strong 时允许回退至锁屏 PIN（未禁用回退时）。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '取消认证、并发锁与非法参数边界保护',
    desc: '验证空 promptMessage 拦截、空闲态 cancelAuthenticate 行为、并发调用锁（app_cancel）与运行中自动取消。',
    action: '运行边界与取消校验',
    steps:
      '1. 点击「运行边界与取消校验」，不要主动完成生物识别验证。\n2. 用例会自动执行：空 promptMessage 校验 → 空闲态 cancelAuthenticate() →（Android / HarmonyOS）发起认证、并发第二次调用验证返回 app_cancel、约 250ms 后自动调用 cancelAuthenticate() 取消。\n3. 核对 Result 日志与自动判定结果 PASS。',
    expected:
      '传入 promptMessage: "" 时 JS 层抛出明确错误；iOS 上 cancelAuthenticate() 拒绝并返回 ERR_UNAVAILABLE；Android / HarmonyOS 空闲态安全 resolve，并发第二次 authenticateAsync() 返回 app_cancel，约 250ms 后调用 cancelAuthenticate() 可及时结束认证且不挂起（未录入凭据时允许返回 not_enrolled / not_available）。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: 'Android 特有弹窗选项与虹膜枚举',
    desc: '在 Android 上验证 AuthenticationType.IRIS 与扩展弹窗选项（promptSubtitle / promptDescription / requireConfirmation）；在 iOS / HarmonyOS 上返回条件不满足。',
    action: '测试 Android 扩展选项',
    precondition: 'Android 设备支持真实弹窗与枚举断言；iOS / HarmonyOS 设备仅验证「条件不满足」提示。',
    steps:
      '1. 点击「测试 Android 扩展选项」。\n2. Android：核对 AuthenticationType.IRIS === 3、supportedAuthenticationTypesAsync() 与带副标题/说明/二次确认按钮的系统弹窗，确认外观后完成人工审核。\n3. iOS / HarmonyOS：核对 Result 明确展示「条件不满足」及当前平台名，无崩溃。',
    expected:
      'Android 上 IRIS === 3 且弹窗正常返回 LocalAuthenticationResult 并进入待人工审核；iOS / HarmonyOS 上进入「条件不满足」。',
  },
  'F-04-002': {
    id: 'F-04-002',
    title: 'iOS 特有 fallbackLabel 回退文案',
    desc: '在 iOS 上真实调用 authenticateAsync 验证 fallbackLabel 回退按钮文案；在 Android / HarmonyOS 上返回条件不满足。',
    action: '测试 iOS 回退文案',
    precondition: 'iOS 设备支持真实弹窗测试；Android / HarmonyOS 设备仅验证「条件不满足」提示。',
    steps:
      '1. 点击「测试 iOS 回退文案」。\n2. iOS：拉起认证弹窗，在认证失败或触发展示时核对回退按钮显示「使用自定义口令」，随后完成人工审核。\n3. Android / HarmonyOS：核对 Result 明确展示「条件不满足」及当前平台名，无崩溃。',
    expected:
      'iOS 上正常返回 LocalAuthenticationResult 并进入待人工审核；Android / HarmonyOS 上进入「条件不满足」。',
  },
} satisfies Record<string, LocalAuthCaseSpec>;

export const expoLocalAuthSections: LocalAuthSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与枚举',
    data: [localAuthCases['F-01-001']],
  },
  {
    id: 'F-02',
    title: 'F-02 硬件能力与录入状态',
    data: [localAuthCases['F-02-001'], localAuthCases['F-02-002']],
  },
  {
    id: 'F-03',
    title: 'F-03 身份认证与边界保护',
    data: [localAuthCases['F-03-001'], localAuthCases['F-03-002']],
  },
  {
    id: 'F-04',
    title: 'F-04 平台特有能力',
    data: [localAuthCases['F-04-001'], localAuthCases['F-04-002']],
  },
  {
    id: 'F-05',
    title: 'F-05 公开接口断言',
    data: [
      {
        id: 'F-05-001',
        title: '生物认证硬件检测',
        desc: '调用 hasHardwareAsync 并验证返回布尔值。',
        action: '运行用例',
        steps: '1. 点击「运行用例」。\n2. 核对 Result 返回布尔值。',
        expected: '返回布尔值。',
      },
      {
        id: 'F-05-002',
        title: '认证信息录入状态',
        desc: '调用 isEnrolledAsync 并验证返回布尔值。',
        action: '运行用例',
        steps: '1. 点击「运行用例」。\n2. 核对 Result 返回布尔值。',
        expected: '返回布尔值。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  hasHardwareAsync: 'F-02-001',
  supportedAuthenticationTypesAsync: 'F-02-001',
  isEnrolledAsync: 'F-02-002',
  getEnrolledLevelAsync: 'F-02-002',
  authenticateAsync: 'F-03-001',
  cancelAuthenticate: 'F-03-002',
  AuthenticationType: 'F-01-001',
  SecurityLevel: 'F-01-001',
};
