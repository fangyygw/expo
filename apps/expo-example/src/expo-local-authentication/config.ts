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
      'hasHardwareAsync 返回 boolean，supportedAuthenticationTypesAsync 返回合法的 AuthenticationType 枚举数组，且两者逻辑一致（supportedTypes 非空时 hasHardware 必为 true）。',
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
      '真机需已声明 ohos.permission.ACCESS_BIOMETRIC 权限；若设备未录入人脸/指纹/锁屏密码，将返回 not_enrolled。',
    steps:
      '1. 可先选择是否开启「禁用设备密码回退」或「强生物识别(strong)」。\n2. 点击「发起身份认证」，在弹出的系统验证框中完成验证或点击取消。\n3. 观察日志中的 LocalAuthenticationResult（success / error）并在弹窗体验符合预期后进行人工审核。',
    expected:
      '系统弹出带有自定义标题的身份认证窗口；验证通过返回 { success: true }，用户取消返回 { success: false, error: "user_cancel" }，未录入返回 { success: false, error: "not_enrolled" }。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '取消认证与非法参数边界保护',
    desc: '验证空 promptMessage 抛出参数异常，以及空闲态调用 cancelAuthenticate 安全返回不崩溃。',
    action: '运行边界与取消校验',
    steps:
      '1. 点击「运行边界与取消校验」。\n2. 查看日志中空字符串 promptMessage 拦截结果及 cancelAuthenticate 调用结果，核对 Result 自动判定为 PASS。',
    expected:
      '传入 promptMessage: "" 时 JS 层抛出明确错误；空闲状态调用 cancelAuthenticate() 正常 resolve 且不崩溃。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: 'Android / iOS 平台特有选项与枚举',
    desc: '说明 Android 特有的 IRIS/promptSubtitle/promptDescription/requireConfirmation 与 iOS 特有的 fallbackLabel 在鸿蒙上不适用。',
    action: '检查平台特有能力',
    precondition: '在 HarmonyOS 设备上运行示例应用。',
    steps:
      '1. 点击「检查平台特有能力」。\n2. 核对 Result 明确展示「条件不满足」以及各 Android / iOS 特有字段的替代说明，无崩溃。',
    expected:
      '在 HarmonyOS 上进入「条件不满足」，明确说明这些枚举与选项为 Android / iOS 平台特有，不适用于 HarmonyOS。',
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
    title: 'F-04 平台特有能力说明',
    data: [localAuthCases['F-04-001']],
  },
];
