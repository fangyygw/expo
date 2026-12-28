import type { CaseSection } from '../validation/SectionedCaseList';

export type LinkingCaseSpec = {
  id: string;
  title: string;
  desc: string;
  api: string;
  action: string;
  precondition: string;
  steps: string;
  expected: string;
  note?: string;
  manual?: boolean;
};

const DEFAULT_PRECONDITION =
  '已安装并打开当前示例应用（app.json 已配置自定义协议 scheme: "expoexample"）。无需额外权限或网络。';

export const linkingCases: Readonly<Record<string, LinkingCaseSpec>> = {
  'F-01-001': {
    id: 'F-01-001',
    title: '解析中文深链',
    desc: '协议、主机、路径、中文与百分号参数解析准确，空链接能抛出校验错误。',
    api: 'Linking.parse(url)',
    action: '解析中文深链',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「解析中文深链」，依次解析含中文参数、三斜杠路径、字面百分号（100%25）的深链，并校验空字符串报错。\n2. 在「执行步骤日志」查看每条链接的输入与解析结果。\n3. 核对下方 Result 自动判定为 PASS。',
    expected:
      '协议 scheme、主机 hostname、路径 path 与中文/百分号 queryParams 均解析准确，传入空字符串按预期抛出校验异常。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '创建多参数深链',
    desc: '支持双斜杠与三斜杠构链，自动过滤 undefined 参数，且可逆解析还原中文、空格与加号。',
    api: 'Linking.createURL(path, options)',
    action: '创建多参数深链',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「创建多参数深链」，分别以默认双斜杠和 isTripleSlashed: true 构建深链，并附带中文、空格、加号及 undefined 参数。\n2. 在「执行步骤日志」查看生成的 URL 与反向 parse 结果。\n3. 核对 Result 自动判定为 PASS。',
    expected:
      '生成合法 expoexample:// 与 expoexample:/// 深链，undefined 参数被过滤，反向 parse 后中文、空格与加号完全还原。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '枚举应用注册协议',
    desc: '清单返回非空字符串数组，当前示例应用包含 expoexample。',
    api: 'Linking.collectManifestSchemes()',
    action: '枚举应用注册协议',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「枚举应用注册协议」，读取 Expo 配置清单中当前平台注册的 URI schemes。\n2. 在「执行步骤日志」查看返回的协议列表。\n3. 核对 Result 自动判定为 PASS。',
    expected: '返回非空字符串数组，且包含当前示例应用的自定义协议 "expoexample"。',
  },
  'F-01-004': {
    id: 'F-01-004',
    title: '解析构建协议',
    desc: '默认解析返回 manifest 中的 expoexample，显式指定 scheme 时返回指定值。',
    api: 'Linking.resolveScheme(options)',
    action: '解析构建协议',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「解析构建协议」，依次测试默认解析 resolveScheme({})、显式匹配协议与静默自定义协议。\n2. 在「执行步骤日志」核对三组入参与返回值。\n3. 核对 Result 自动判定为 PASS。',
    expected:
      '默认解析返回 "expoexample"，显式传入 scheme 时返回传入值（如 "expoexample"、"custom-test"）。',
  },
  'F-01-005': {
    id: 'F-01-005',
    title: '查询 Expo 清单',
    desc: '返回布尔值 true，表示当前示例应用已正确挂载 expo-constants 清单。',
    api: 'Linking.hasConstantsManifest()',
    action: '查询 Expo 清单',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「查询 Expo 清单」，检查当前运行环境是否可读取 expo-constants 配置清单。\n2. 在「执行步骤日志」查看返回值。\n3. 核对 Result 自动判定为 PASS。',
    expected: '返回布尔值 true，表明独立示例应用的 Expo 清单可读。',
  },
  'F-01-006': {
    id: 'F-01-006',
    title: '查询自定义协议',
    desc: '返回布尔值 true，表示当前示例应用已定义自定义协议。',
    api: 'Linking.hasCustomScheme()',
    action: '查询自定义协议',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「查询自定义协议」，检查当前应用是否启用了自定义 URI scheme。\n2. 在「执行步骤日志」核对返回值与已注册协议列表。\n3. 核对 Result 自动判定为 PASS。',
    expected: '返回布尔值 true，表示当前示例应用定义了自定义协议。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '读取初始地址',
    desc: '未通过深链进入时返回 null；通过深链进入或触发自环测试深链后返回可解析 URL。',
    api: 'Linking.getInitialURL()',
    action: '读取初始地址',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 直接点击「读取初始地址」：若为普通图标启动，预期返回 null；若曾触发深链，预期返回对应 URL。\n2. （可选复测）点击「触发测试深链」向本页发送一条 expoexample:/// 深链，再点击「读取初始地址」，核对返回包含本次 probe 标识。\n3. 查看 Result 自动判定为 PASS。',
    expected: '无深链时返回 null；有深链时返回非空 URL 字符串，且 parse 后包含有效 scheme。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '读取最近一次深链',
    desc: '同步读取原生缓存的启动/最近深链，无深链返回 null，有深链返回可解析 URL。',
    api: 'Linking.getLinkingURL()',
    action: '读取最近一次深链',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「读取最近一次深链」，同步调用 getLinkingURL() 并核对与 getInitialURL() 一致。\n2. （可选复测）点击「触发测试深链」后再次点击「读取最近一次深链」，核对同步返回已更新为最新深链。\n3. 查看 Result 自动判定为 PASS。',
    expected: '同步返回 null 或可解析的 URL 字符串，且与异步 getInitialURL() 返回值保持一致。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: '读取深链 Hook',
    desc: '实时展示 useLinkingURL() 当前值，并支持触发测试深链验证响应式更新。',
    api: 'Linking.useLinkingURL()',
    action: '读取深链 Hook',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 先在「交互测试」顶部查看「Hook 当前实时值」。\n2. 点击「读取深链 Hook」，校验 Hook 返回值为 null 或可解析 URL，且与 getLinkingURL() 一致。\n3. （可选复测）点击「发送测试深链观察更新」，观察顶部实时值自动变为带新 probe 的深链，再点一次「读取深链 Hook」确认 PASS。',
    expected: 'useLinkingURL() 返回 null 或可解析 URL，并与当前缓存深链保持同步。',
  },
  'F-02-004': {
    id: 'F-02-004',
    title: '读取兼容 URL Hook',
    desc: '验证已废弃但公开兼容的 useURL() Hook 与最新深链状态一致。',
    api: 'Linking.useURL()',
    action: '读取兼容 URL Hook',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 先在「交互测试」顶部查看「useURL() 实时值」。\n2. 点击「读取兼容 URL Hook」，校验返回值为 null 或可解析 URL。\n3. （可选复测）点击「发送测试深链观察更新」，观察实时值自动更新后再次校验 PASS。',
    expected: 'useURL() 返回 null 或可解析的 URL，收到新深链时能够自动刷新。',
    note: '官方已将 useURL() 标记为 @deprecated，生产代码请优先使用 useLinkingURL()；本用例用于验证向后兼容能力。',
  },
  'F-02-005': {
    id: 'F-02-005',
    title: '解析首次启动地址',
    desc: '有启动深链时解析结果与 parse(getInitialURL()) 一致；无深链时四个字段均为 null。',
    api: 'Linking.parseInitialURLAsync()',
    action: '解析首次启动地址',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「解析首次启动地址」，程序同时读取 getInitialURL() 与 parseInitialURLAsync() 并逐字段比对。\n2. 在「执行步骤日志」查看 scheme、hostname、path、queryParams 四项明细。\n3. 核对 Result 自动判定为 PASS。',
    expected:
      '冷启动地址非空时，parseInitialURLAsync() 与 parse(url) 协议、路径一致；无地址时 scheme/hostname/path/queryParams 全为 null。',
  },
  'F-02-006': {
    id: 'F-02-006',
    title: '清除缓存启动地址',
    desc: '确认清除前存在深链缓存，调用 clearInitialURL() 后同步与异步读取均变为 null。',
    api: 'Linking.clearInitialURL()',
    action: '清除缓存启动地址',
    precondition:
      '需先存在一条已缓存的深链（可通过点击本页「1. 写入测试深链缓存」按钮自动注入，或从外部通过 expoexample:/// 拉起应用）。Web 端不支持清除浏览器地址栏。',
    steps:
      '1. 查看「当前缓存深链」：若显示 null，请先点击「1. 写入测试深链缓存」并等待状态刷新为非空 URL。\n2. 点击「清除缓存启动地址」，程序调用 clearInitialURL()。\n3. 在「执行步骤日志」与 Result 确认清除后 getLinkingURL() 与 getInitialURL() 均为 null，自动判定为 PASS。',
    expected: '清除前缓存非空；调用 clearInitialURL() 后缓存变为 null，后续读取均为 null。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '查询深链处理能力',
    desc: '校验本应用协议 expoexample:///、tel/sms 系统协议返回 true，非法链接返回 false，空链接报错。',
    api: 'Linking.canOpenURL(url)',
    action: '查询深链处理能力',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「查询深链处理能力」，程序依次检测 expoexample:///、tel:10086、sms:10086、非法无协议文本以及空字符串。\n2. 在「执行步骤日志」核对 5 项实测结果。\n3. 核对 Result 自动判定为 PASS。',
    expected:
      '本应用已注册的 expoexample:/// 及 tel:/sms: 返回 true；非法无协议字符串安全返回 false；空字符串按预期抛出参数校验错误。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '打开本应用测试深链',
    desc: '通过操作系统打开 expoexample:/// 自环深链，确认 openURL 返回 true 且原生事件成功回传。',
    api: 'Linking.openURL(url)',
    action: '打开本应用测试深链',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「打开本应用测试深链」，程序构造指向当前用例页的 expoexample:/// 深链并调用 openURL()。\n2. 系统通过 Ability 路由回传深链，程序自动校验 openURL 返回 true 且收到本次唯一标识。\n3. （可选）点击「打开外部网页」验证系统浏览器拉起效果；核对下方 Result 自动判定为 PASS。',
    expected: 'canOpenURL 返回 true，openURL 返回 true，且本应用成功接收到系统派发的本次测试深链。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: '打开当前应用设置',
    desc: '调用 openSettings() 调起系统应用详情设置页，由测试人员目视确认后返回。',
    api: 'Linking.openSettings()',
    action: '打开当前应用设置',
    precondition: '在 HarmonyOS / Android / iOS 真机或模拟器运行本应用（Web 浏览器无系统应用设置页）。',
    steps:
      '1. 点击「打开当前应用设置」，程序调用 openSettings() 并前置校验无报错。\n2. 观察系统是否自动跳转到「expo-example」的应用信息/权限设置界面。\n3. 确认后按系统返回键回到本页，在 Result 完成人工审核。',
    expected: 'API 正常返回不报错，系统弹出当前示例应用的设置详情页面（需人工目视确认）。',
    manual: true,
  },
  'F-03-004': {
    id: 'F-03-004',
    title: '打开 Android 应用管理设置',
    desc: 'Android 专属接口；HarmonyOS / iOS / Web 不可用，应安全抛出 UnavailabilityError 并清晰提示原因。',
    api: 'Linking.sendIntent(action, extras)',
    action: '打开 Android 应用管理设置',
    precondition:
      'Android 平台可实际拉起系统应用管理页；HarmonyOS / iOS / Web 属于平台限制（不可鸿蒙化），预期触发「条件不满足」并说明不支持原因。',
    steps:
      '1. 点击「打开 Android 应用管理设置」。\n2. 在 HarmonyOS 上：程序会实测调用 sendIntent 并捕获预期的 UnavailabilityError（不崩溃、不静默通过），随后 Result 显示「条件不满足」与不可鸿蒙化原因。\n3. 在 Android 上：系统应打开应用管理设置页，返回后在 Result 完成人工审核。',
    expected:
      'Android 打开系统应用管理设置界面；HarmonyOS 等非 Android 平台安全抛出 UnavailabilityError 并展示不支持原因（不崩溃、不静默通过）。',
    note: '不可鸿蒙化说明：Linking.sendIntent 是 Android 专属 Intent 能力（@platform android），HarmonyOS 系统无 Android Intent 机制。鸿蒙侧如需拉起系统页面或跨应用跳转，请使用 Linking.openURL / Linking.openSettings 或 expo-intent-launcher。',
    manual: true,
  },
  'F-03-005': {
    id: 'F-03-005',
    title: '观察深链 URL 事件',
    desc: '注册 url 事件监听，通过 openURL 发送带随机标识的深链，验证回调触发与移除监听。',
    api: 'Linking.addEventListener("url", handler)',
    action: '观察深链 URL 事件',
    precondition: '在 HarmonyOS / Android / iOS 客户端运行本应用（Web 端不触发原生深链事件）。',
    steps:
      '1. 点击「观察深链 URL 事件」，程序注册 addEventListener("url", handler) 并生成带时间戳 demoMarker 的深链。\n2. 程序调用 openURL 触发系统深链派发，等待监听回调并校验 scheme 与 demoMarker，最后调用 subscription.remove() 清理监听。\n3. 在「执行步骤日志」和 Result 核对自动判定为 PASS。',
    expected: '监听器收到带本轮 demoMarker 的 expoexample 深链事件，且在结束时成功移除监听。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: '验证中文、加号与空格',
    desc: '验证中文、空格、加号、字面百分号及 & 等特殊字符经 createURL -> parse 往返完全还原。',
    api: 'Linking.createURL + Linking.parse',
    action: '验证中文、加号与空格',
    precondition: DEFAULT_PRECONDITION,
    steps:
      '1. 点击「验证中文、加号与空格」，依次对多组含中文、空格、加号、字面百分号(%)与符号(&/=)的参数执行 createURL → parse 往返测试。\n2. 在「执行步骤日志」核对每组原始值、编码 URL 与还原值。\n3. 核对 Result 自动判定为 PASS。',
    expected: '全部测试样例经 createURL 生成并由 parse 解析后，参数值与原始输入逐字一致。',
  },
};

function toSectionData(ids: readonly string[]) {
  return ids.map((id) => {
    const spec = linkingCases[id]!;
    return { id: spec.id, title: spec.title, desc: spec.desc };
  });
}

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 地址构建、解析与清单',
    data: toSectionData(['F-01-001', 'F-01-002', 'F-01-003', 'F-01-004', 'F-01-005', 'F-01-006']),
  },
  {
    id: 'F-02',
    title: 'F-02 启动地址与 Hooks',
    data: toSectionData(['F-02-001', 'F-02-002', 'F-02-003', 'F-02-004', 'F-02-005', 'F-02-006']),
  },
  {
    id: 'F-03',
    title: 'F-03 系统跳转与事件',
    data: toSectionData(['F-03-001', 'F-03-002', 'F-03-003', 'F-03-004', 'F-03-005']),
  },
  {
    id: 'F-04',
    title: 'F-04 中文参数往返',
    data: toSectionData(['F-04-001']),
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'parse': 'F-01-001',
  'createURL': 'F-01-002',
  'collectManifestSchemes': 'F-01-003',
  'resolveScheme': 'F-01-004',
  'hasConstantsManifest': 'F-01-005',
  'hasCustomScheme': 'F-01-006',
  'getInitialURL': 'F-02-001',
  'getLinkingURL': 'F-02-002',
  'useLinkingURL': 'F-02-003',
  'useURL': 'F-02-004',
  'parseInitialURLAsync': 'F-02-005',
  'clearInitialURL': 'F-02-006',
  'canOpenURL': 'F-03-001',
  'openURL': 'F-03-002',
  'openSettings': 'F-03-003',
  'sendIntent': 'F-03-004',
  'addEventListener': 'F-03-005',
};
