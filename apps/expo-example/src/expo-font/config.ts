export type FontCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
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
    desc: '验证随应用预打包的 AntDesign 字体已自动注册。',
    action: '检查内置字体',
    expected: '应用启动后，预打包字体 AntDesign 已注册，且不处于加载中。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '加载状态与同名并发',
    desc: '并发加载同一系列，检查 isLoading 与去重结果。',
    action: '并发加载',
    expected: '加载过程中 isLoading 为 true，两个调用都完成后只出现一个字体系列，结束后已清理。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '批量加载与注销',
    desc: '加载两种资源形式，验证单独注销、同名重载和批量注销。',
    action: '执行加载与注销',
    expected: '只注销第一个字体时第二个仍可查询。同名字体可重新加载，批量注销两个测试字体后内置字体仍可用。',
  },
  'F-01-004': {
    id: 'F-01-004',
    title: 'useFonts 加载',
    desc: '验证 useFonts Hook 的加载状态、错误值与查询一致性。',
    action: '挂载 Hook',
    steps: '点击「挂载 Hook」，等待字体加载完成并查看 Result。',
    expected: 'Hook 返回 loaded=true、error=null，字体在查询列表中可见。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '加载参数错误',
    desc: '验证非法参数组合、缺失资源和空系列名错误码。',
    action: '验证非法参数',
    expected: '错误的参数组合、缺失字体资源和空系列名分别返回对应错误码，失败系列均不处于加载中。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '拒绝空字体文件',
    desc: '加载沙箱零字节 .ttf 文件，核对错误码与注册状态。',
    action: '加载空文件',
    expected: '沙箱中的零字节字体文件返回 ERR_FONT_SOURCE，且不会注册该字体系列。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '文字渲染为 PNG',
    desc: '验证不同字号、颜色、行高和字体系列渲染输出 PNG。',
    action: '渲染并校验 PNG',
    expected: '缓存中生成有效 PNG，像素尺寸与返回值一致，48 号文字比 24 号宽，自定义样式参数可用。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '渲染参数与上限',
    desc: '验证空文本、非法字号/行高及超长文本错误码。',
    action: '验证渲染错误',
    expected: '空文本、零字号、负行高和超过 10 万码元的文本分别返回对应错误码。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: 'Text 字形渲染',
    desc: '对比预打包字体与运行时加载字体的 Text 字形效果。',
    action: '加载并对比字形',
    expected: '两枚字形均显示为同样的实验烧瓶图标，无空白或缺字方框。',
  },
} satisfies Record<string, FontCaseSpec>;

export const expoFontSections: FontSection[] = [
  {
    id: 'F-01',
    title: 'F-01 加载与查询',
    data: [fontCases['F-01-001'], fontCases['F-01-002'], fontCases['F-01-003'], fontCases['F-01-004']],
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
    data: [
      { id: 'F-04-001', title: 'isLoaded', desc: '字体在注册前、加载后、注销后分别返回 false、true、false。', action: 'isLoaded', expected: '字体在注册前、加载后、注销后分别返回 false、true、false。' },
      { id: 'F-04-002', title: 'isLoading', desc: '加载前、发起加载后和加载完成后分别返回 false、true、false。', action: 'isLoading', expected: '加载前、发起加载后和加载完成后分别返回 false、true、false。' },
    ],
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
