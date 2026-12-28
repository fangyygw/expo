export type GLCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type GLSection = {
  id: string;
  title: string;
  data: GLCaseSpec[];
};

export const glCases = {
  'F-04-002': {
    id: 'F-04-002',
    title: '合成帧纹理上传和释放',
    desc: '不访问相机，用一个红色像素检查预览纹理的上传路径。',
    action: '验证纹理',
    steps: '1. 点击「验证纹理」。\n2. 观察 Result 中的自动断言结论，确认合成帧纹理上传、绑定还原、像素回读与重复释放均通过。',
    expected: '纹理上传与读回一致（rgba 255,0,0,255），原 TEXTURE_BINDING_2D 绑定得到还原，首次释放返回 true、重复释放返回 false。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: '大帧截图与跨块像素',
    desc: '绘制红蓝双色画面，检查 192 KiB 分块前后的像素。',
    action: '绘制并验证',
    steps: '1. 点击「绘制并验证」。\n2. 自动创建 256×256 离屏帧缓冲（上部蓝、底部 64 行红），执行跨块 PNG 截图及翻转截图并校验 6 处采样像素与绑定恢复。\n3. 查看 Result 自动判定结果。',
    expected: '原始 256 KiB 像素跨两个分块。第 191 行为蓝色，第 192 行为红色，翻转前后像素与读写绑定均正确且临时文件已自动清理。',
  },
  'F-01-001': {
    id: 'F-01-001',
    title: '模块导出与原生能力检查',
    desc: '验证 ExpoGL 原生模块注册、JS 导出面（GLView 静态/实例方法、GLLoggingOption、getWorkletContext）及原生异步方法。',
    action: '检查模块导出',
    steps: '1. 点击「检查模块导出」。\n2. 查看 Result 自动校验明细，确认 JS 导出与原生方法完整注册。',
    expected: 'ExpoGL 原生模块已注册，JS 层导出 GLView（含静态方法、实例方法与 NativeView）、GLLoggingOption 及 getWorkletContext，原生侧包含 createContextAsync、destroyContextAsync、takeSnapshotAsync、destroyObjectAsync、createCameraTextureAsync。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: 'GLView 上下文创建与清屏渲染',
    desc: '验证 GLView onContextCreate 握手、有效 contextId 与视口尺寸，以及多色 clearColor/clear/endFrameEXP 呈现。',
    action: '切换清屏色',
    steps: '1. 等待下方 GLView 完成 onContextCreate 握手，确认状态栏显示上下文 ID 与视口宽高。\n2. 多次点击「切换清屏色」，观察画布依次切换为深蓝、墨绿、绛紫、炭黑并核对 gl.getError() === 0。',
    expected: 'onContextCreate 回调触发并获得正整数 contextId 与非零 drawingBuffer 尺寸，每次清屏后画面颜色同步变化且 gl.getError() 返回 NO_ERROR（0）。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: 'GLSL 着色器编译与彩色三角形渲染',
    desc: '验证顶点/片元着色器编译、Program 链接、顶点缓冲绑定及三原色插值三角形绘制。',
    action: '重新绘制三角形',
    steps: '1. 等待 GLView 上下文就绪后自动完成 GLSL ES 1.00 着色器编译、链接并绘制 RGB 彩色三角形。\n2. 观察画布中央是否显示左下红、右下绿、顶蓝的平滑渐变三角形，可点击「重新绘制三角形」重复校验。',
    expected: '顶点与片元着色器 COMPILE_STATUS 均为 true，Program LINK_STATUS 为 true，gl.getError() 为 0，画布清晰呈现三原色渐变三角形。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'readPixels 多色清屏像素校验',
    desc: '依次以红、绿、蓝、青四组颜色清屏并在 endFrameEXP 前调用 readPixels 回读中心与四角像素进行断言。',
    action: '执行 readPixels 像素校验',
    steps: '1. 等待 GLView 上下文就绪。\n2. 点击「执行 readPixels 像素校验」，查看 4 组颜色回读结果与最终画布颜色。',
    expected: '4 组清屏色在中心及采样点的 readPixels 实测 RGB 均与目标色误差 ≤ 2、Alpha 为 255，且 gl.getError() 为 0。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'takeSnapshotAsync 截图格式校验与预览',
    desc: '绘制彩色三角形并呈现后，验证 JPEG / PNG / WebP（含 compress 与 flip）截图、文件头字节校验与缩略图预览。',
    action: '全格式截图校验',
    steps: '1. 等待下方 GLView 绘制彩色三角形并就绪。\n2. 点击「全格式截图校验」（或点击单个格式按钮），核对返回的 localUri/宽高、文件头签名以及下方 Image 缩略图预览。',
    expected: 'JPEG、PNG、WebP 截图均返回有效 file:// localUri 与正整数宽高，落盘文件头与对应编码格式匹配（不支持 WebP 时自动回退 PNG），预览图清晰显示彩色三角形。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '离屏上下文创建、FBO 渲染、localUri 纹理加载与销毁',
    desc: '验证 GLView.createContextAsync 创建无头上下文、64×64 FBO 离屏渲染、静态 takeSnapshotAsync + texImage2D(localUri) 回环校验、flushEXP/__expoSetLogging 及 destroyContextAsync 幂等销毁。',
    action: '执行离屏上下文闭环',
    steps: '1. 点击「执行离屏上下文闭环」。\n2. 观察 Result 自动判定结论与实测像素/销毁明细。',
    expected: 'createContextAsync 返回有效 contextId，FBO 离屏清屏与 readPixels 一致，快照 localUri 经 texImage2D 加载后像素吻合，flushEXP/__expoSetLogging 正常；destroyContextAsync 首次返回 true、重复及未知 ID 返回 false，临时快照已清理。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: 'getWorkletContext 线程渲染与开关对比',
    desc: '验证 enableExperimentalWorkletSupport 开启/关闭时，在 worklet 线程通过 getWorkletContext 获取上下文并执行清屏与像素回读。',
    action: '在 Worklet 线程执行清屏',
    steps: '1. 先在「worklet 支持 = 开」状态下等待 GLView 就绪，点击「在 Worklet 线程执行清屏」，核对读回像素与目标色一致。\n2. 点击「关闭 worklet 支持」重建 GLView 后再次点击「在 Worklet 线程执行清屏」，核对 getWorkletContext 返回 undefined。',
    expected: '开启 enableExperimentalWorkletSupport 时，worklet 线程可通过 getWorkletContext(contextId) 正常清屏、readPixels 校验一致并 endFrameEXP；关闭时返回 undefined。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: '视图卸载重建与上下文/对象清理防泄漏',
    desc: '验证 GLView 卸载后原生自动释放上下文与 worklet 注册表，重挂载分配新递增 contextId，且未知对象 destroyObjectAsync 返回 false。',
    action: '执行卸载重建防泄漏校验',
    steps: '1. 等待下方 GLView 首次挂载就绪。\n2. 点击「执行卸载重建防泄漏校验」，自动执行：记录首次 contextId → 校验未知对象销毁 → 卸载视图 → 确认旧上下文已释放且 worklet 已注销 → 重新挂载并验证新 contextId 递增。',
    expected: '卸载后旧 contextId 已被原生清理（destroyContextAsync 返回 false、worklet 查询为空），重挂载获得严格递增的新 contextId，未知对象 destroyObjectAsync 返回 false，无上下文泄漏。',
  },
  'F-03-004': {
    id: 'F-03-004',
    title: '相机实时纹理',
    desc: '将已授权的预览帧上传为 GL 纹理，检查像素和资源释放。',
    action: '检查并释放纹理',
    precondition: '已安装示例应用且运行在具备摄像头的 HarmonyOS 真机上。',
    steps: '1. 点击「开启相机预览」并允许相机权限。\n2. 等待相机预览画面与 GL 上下文就绪后，点击「检查并释放纹理」。\n3. 观察 Result 自动断言结论（如拒绝相机权限则显示条件不满足）。',
    expected: 'createCameraTextureAsync 生成有效纹理且像素回读成功（alpha=255, getError=0），destroyObjectAsync 释放返回 true，测试结束自动关闭预览。',
  },
} satisfies Record<string, GLCaseSpec>;

export const expoGLSections: GLSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与基础渲染',
    data: [
      glCases['F-01-001'],
      glCases['F-01-002'],
      glCases['F-01-003'],
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 像素回读与帧缓冲快照',
    data: [
      glCases['F-02-001'],
      glCases['F-02-002'],
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 离屏上下文、Worklet 与生命周期',
    data: [
      glCases['F-03-001'],
      glCases['F-03-002'],
      glCases['F-03-003'],
      glCases['F-03-004'],
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 大帧截图',
    data: [glCases['F-04-001'], glCases['F-04-002']],
  },
  {
    id: 'F-05',
    title: 'F-05 自动验证',
    data: [
      {
        id: 'F-05-001',
        title: '离屏绘制与截图',
        desc: '建立 WebGL 上下文，清屏后逐字节读取 RGBA，导出 PNG 并释放上下文。',
        action: '运行用例',
        expected: '建立 WebGL 上下文，清屏后逐字节读取 RGBA，导出 PNG 并释放上下文。',
      },
    ],
  },
];
