export type ImageLoaderCaseSpec = {
  id: string;
  title: string;
  desc: string;
  precondition?: string;
  steps: string;
  expected: string;
};

export type ImageLoaderSection = {
  id: string;
  title: string;
  data: ImageLoaderCaseSpec[];
};

export const imageLoaderCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: 'Promise 图片加载',
    desc: '验证展示与编辑 Promise 接口解码 base64 PNG。',
    steps: '点击「运行用例」，分别用展示和编辑 Promise 接口解码 base64 PNG。',
    expected: '两次均得到可编辑 3×2 图像，首像素 RGBA 为 255,0,0,255。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '回调图片加载',
    desc: '验证展示与编辑回调接口解码 base64 PNG。',
    steps: '点击「运行用例」，分别用展示和编辑回调接口解码 base64 PNG。',
    expected: '两次成功回调均返回可编辑 3×2 图像，首像素 RGBA 为 255,0,0,255。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '应用打包资源',
    desc: '验证 rawfile://、相对资源名与 asset:// 路径解码。',
    steps: '点击「运行用例」，用 rawfile:// URI、相对资源名和 asset:// URI 加载同一张 PNG。',
    expected: '三种 URI 均解码为预期的 3×2 红色首像素图像。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '沙箱文件路径',
    desc: '验证沙箱绝对路径与 file:// URI 解码。',
    steps: '点击「运行用例」，将 PNG 写入临时目录，再用绝对路径和 file:// URI 分别加载。',
    expected: '两种路径均解码为预期的 3×2 红色首像素图像。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: '远程 HTTPS 图片',
    desc: '验证展示与编辑接口下载并解码远程 HTTPS 图片。',
    precondition: 'HarmonyOS 宿主已注册 ImageLoader 原生探针且设备具备外网连接；iOS / Android 将提示条件不满足。',
    steps: '点击「运行用例」，分别用展示和编辑接口下载并解码远程 HTTPS PNG 图片。',
    expected: '两次均返回宽高大于 0 的可编辑图像，并显示解码预览。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '编辑副本隔离',
    desc: '验证连续两次编辑加载返回独立 PixelMap 副本。',
    steps: '点击「运行用例」，加载两份独立图片，将第一份缩放两倍。',
    expected: '第一份变为 6×4，第二份保持 3×2。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: '无效图片输入',
    desc: '验证空地址、损坏数据、非法协议与越界路径错误码。',
    steps: '点击「运行用例」，用展示 Promise 和编辑回调分别提交空地址、损坏 PNG、不支持的协议及非法资源路径。',
    expected: '全部请求均返回 ERR_IMAGE_LOADER。',
  },
} satisfies Record<string, ImageLoaderCaseSpec>;

export const expoImageLoaderSections: ImageLoaderSection[] = [
  {
    id: 'F-01',
    title: 'F-01 加载接口',
    data: [imageLoaderCases['F-01-001'], imageLoaderCases['F-01-002']],
  },
  {
    id: 'F-02',
    title: 'F-02 图片来源',
    data: [imageLoaderCases['F-02-001'], imageLoaderCases['F-02-002'], imageLoaderCases['F-02-003']],
  },
  {
    id: 'F-03',
    title: 'F-03 图片编辑',
    data: [imageLoaderCases['F-03-001']],
  },
  {
    id: 'F-04',
    title: 'F-04 错误处理',
    data: [imageLoaderCases['F-04-001']],
  },
];
