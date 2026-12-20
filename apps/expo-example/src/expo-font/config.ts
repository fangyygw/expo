export type FontCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
  manual?: boolean;
};

export type FontSection = {
  id: string;
  title: string;
  data: FontCaseSpec[];
};

export const fontCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '预打包字体查询',
    desc: '验证通过 app.json expo-font 插件预打包的 AntDesign 字体已随应用自动注册。',
    action: '检查内置字体',
    precondition: '已安装通过 expo-font 配置插件预打包 AntDesign.ttf 的 HarmonyOS 示例应用。',
    steps: '1. 点击「检查内置字体」，调用 isLoaded / getLoadedFonts / isLoading 查询 AntDesign。\n2. 查看 Result 自动判定结果（PASS / FAIL）。',
    expected: '应用启动后无需运行时 loadAsync，预打包字体 AntDesign 即已注册（isLoaded=true、在 getLoadedFonts() 中存在、isLoading=false）。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '加载状态与同名并发',
    desc: '并发加载同一系列，检查 isLoading、去重结果与清理状态。',
    action: '并发加载',
    steps: '1. 点击「并发加载」，同时发起两次同名字体 loadAsync 调用。\n2. 查看 Result 自动判定结果（PASS / FAIL）。',
    expected: '并发加载过程中 isLoading 为 true，两个调用完成后 getLoadedFonts() 中仅出现 1 次，清理后 isLoaded 恢复为 false。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '批量加载与注销',
    desc: '加载两种资源形式，验证单独注销、同名重载和批量注销。',
    action: '执行加载与注销',
    steps: '1. 点击「执行加载与注销」，依次执行对象映射加载、单独注销、同名重载与批量注销。\n2. 查看 Result 自动判定结果（PASS / FAIL）。',
    expected: '单独注销第一个字体时第二个仍可查询；同名字体可重新加载；批量注销两个测试字体后预打包字体 AntDesign 仍保持可用。',
  },
  'F-01-004': {
    id: 'F-01-004',
    title: 'useFonts 加载',
    desc: '验证 useFonts Hook 的加载状态、错误值与查询一致性。',
    action: '挂载 Hook',
    steps: '1. 点击「挂载 Hook」，挂载调用 useFonts 的测试子组件。\n2. 等待加载完成后查看 Result 自动判定结果（PASS / FAIL）。',
    expected: 'Hook 返回 loaded=true、error=null，且 isLoaded / getLoadedFonts 查询一致。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '加载参数错误',
    desc: '验证非法参数组合、缺失资源和空系列名错误码。',
    action: '验证非法参数',
    steps: '1. 点击「验证非法参数」，分别以对象+第二参数、缺失 source、空 fontFamily 调用 loadAsync。\n2. 查看 Result 自动判定结果（PASS / FAIL）。',
    expected: '分别返回 ERR_FONT_API、ERR_FONT_SOURCE、ERR_FONT_FAMILY，且失败系列均未注册且不处于加载中。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '拒绝空文件与非法路径',
    desc: '加载沙箱零字节 .ttf 文件、缺失路径或目录路径，核对拒绝结果与注册状态。',
    action: '加载非法字体源',
    steps: '1. 点击「加载非法字体源」，在 HarmonyOS 校验零字节 .ttf 与目录路径；在 iOS 校验零字节 .ttf、缺失路径与目录路径；在 Android 校验零字节 .ttf 与缺失路径（上游 Android FontLoaderModule 未校验 file.isFile）。\n2. 查看 Result 自动判定结果（PASS / FAIL）。',
    expected: 'HarmonyOS 均返回 ERR_FONT_SOURCE；Android / iOS 均拒绝加载，且测试字体系列均未注册。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '文字渲染为 PNG',
    desc: '验证不同字号、颜色、行高、自定义字体及含空格字体系列渲染输出 PNG。',
    action: '渲染并校验 PNG',
    steps: '1. 点击「渲染并校验 PNG」，依次校验 24/48 号文本、自定义样式图标及含空格字体系列名称的 PNG 字节头与像素尺寸。\n2. 查看 Result 自动判定结果（PASS / FAIL）。',
    expected: '缓存中均生成合法 PNG（含 PNG 签名与 IHDR 块），像素尺寸与返回值匹配，48 号文字比 24 号宽，自定义样式与含空格字体名均正常输出。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '渲染参数与上限',
    desc: '验证空文本、非法字号/行高以及非法颜色或超长文本的错误处理与回退行为。',
    action: '验证渲染错误',
    steps: '1. 点击「验证渲染错误」，HarmonyOS 传入空文本、size=0、lineHeight=-1 和 100001 长度文本；Android / iOS 传入空文本、size=0、lineHeight=-1 和非法颜色。\n2. 查看 Result 自动判定结果（PASS / FAIL）。',
    expected: 'HarmonyOS 分别返回 ERR_FONT_RENDER_EMPTY、ERR_FONT_RENDER_OPTIONS、ERR_FONT_RENDER_OPTIONS、ERR_FONT_RENDER_TOO_LARGE；Android 空文本、size=0、lineHeight=-1 拒绝，非法颜色拒绝或回退默认黑色合法 PNG；iOS 空文本拒绝，size=0、lineHeight=-1 与非法颜色拒绝或回退合法 PNG。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: 'Text 字形渲染',
    desc: '对比预打包字体与运行时加载字体的 Text 字形效果（需人工目视核对）。',
    action: '加载并对比字形',
    steps: '1. 点击「加载并对比字形」，等待两个字体系列完成注册断言。\n2. 目视核对下方左右两枚字形预览，确认均显示为一致的实验烧瓶图标且无空白/缺字方框。\n3. 本项渲染视觉效果无法自动识别，Result 标记为「待人工审核」。',
    expected: '左右两枚字形均正常显示为一致的实验烧瓶图标，无空白、乱码或缺字方框。',
    manual: true,
  },
  'F-04-001': {
    id: 'F-04-001',
    title: 'isLoaded 状态流转',
    desc: '验证字体在注册前、加载后、注销后分别返回 false、true、false。',
    action: '验证 isLoaded 状态',
    steps: '1. 点击「验证 isLoaded 状态」，自动对临时字体执行加载前查询、加载后查询和注销后查询。\n2. 查看 Result 自动判定结果（PASS / FAIL）。',
    expected: 'isLoaded 在注册前、加载后、注销后依次返回 false → true → false。',
  },
  'F-04-002': {
    id: 'F-04-002',
    title: 'isLoading 加载态流转',
    desc: '验证字体在加载前、发起加载后、加载完成后分别返回 false、true、false。',
    action: '验证 isLoading 状态',
    steps: '1. 点击「验证 isLoading 状态」，自动发起字体加载并采样加载前、进行中与完成后的 isLoading 值。\n2. 查看 Result 自动判定结果（PASS / FAIL）。',
    expected: 'isLoading 在加载前、发起加载后和加载完成后依次返回 false → true → false。',
  },
} satisfies Record<string, FontCaseSpec>;

export const expoFontSections: FontSection[] = [
  {
    id: 'F-01',
    title: 'F-01 加载与查询',
    data: [
      fontCases['F-01-001'],
      fontCases['F-01-002'],
      fontCases['F-01-003'],
      fontCases['F-01-004'],
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 加载错误',
    data: [fontCases['F-02-001'], fontCases['F-02-002']],
  },
  {
    id: 'F-03',
    title: 'F-03 文字渲染',
    data: [fontCases['F-03-001'], fontCases['F-03-002'], fontCases['F-03-003']],
  },
  {
    id: 'F-04',
    title: 'F-04 单 API 状态查询',
    data: [fontCases['F-04-001'], fontCases['F-04-002']],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'getLoadedFonts': 'F-01-001',
  'loadAsync': 'F-01-003',
  'useFonts': 'F-01-004',
  'renderToImageAsync': 'F-03-001',
  'isLoaded': 'F-04-001',
  'isLoading': 'F-04-002',
};
