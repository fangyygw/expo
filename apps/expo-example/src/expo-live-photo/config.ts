export type LivePhotoCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type LivePhotoSection = {
  id: string;
  title: string;
  data: LivePhotoCaseSpec[];
};

export const livePhotoCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '原生模块导出与可用性检测',
    desc: '验证 ExpoLivePhoto 原生模块、LivePhotoView 导出及 LivePhotoView.isAvailable() 与原生一致。',
    action: '检查模块导出',
    expected:
      'ExpoLivePhoto 原生模块已注册且暴露 isAvailable；JS 导出 LivePhotoView 与静态方法 LivePhotoView.isAvailable()，返回值类型为 boolean 且与原生侧一致。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '沙箱样例加载与事件链',
    desc: '将内置样例准备到应用沙箱并加载，观察 onLoadStart → onPreviewPhotoLoad → onLoadComplete 及清空/卸载。',
    action: '加载内置样例',
    steps:
      '1. 点击「加载内置样例」，等待预览图显示并观察事件序列。\n2. 点击「清空 source」与「卸载/挂载组件」，核对界面清空与重新挂载无异常。',
    expected:
      '静态预览图正常显示；事件按 onLoadStart → onPreviewPhotoLoad → onLoadComplete 顺序触发且无 onLoadError；清空或卸载组件后不崩溃。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '绝对路径、特殊文件名与资源切换',
    desc: '验证 / 开头绝对路径、含中文/空格/%/# 的特殊文件名，以及两套样例之间切换重加载。',
    action: '加载特殊文件名样例',
    steps:
      '1. 依次点击「加载标准样例」「加载备用样例」「加载绝对路径样例」「加载特殊文件名样例」。\n2. 观察预览画面随资源切换更新，且所有格式均能触发 onLoadComplete。',
    expected:
      '绝对路径、包含中文/空格/百分号/井号的文件 URI 以及样例切换均能正常解码加载并触发 onLoadComplete，切换资源时自动停止先前播放。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: 'startPlayback 与 stopPlayback 控制',
    desc: '验证 ref.startPlayback()、full/hint 播放样式、stopPlayback() 及加载前调用无副作用。',
    action: '准备并加载样例',
    steps:
      '1. 先在未加载状态下点击「未就绪调用 startPlayback」，确认无报错无播放。\n2. 点击「准备并加载样例」，待状态变为「可播放」后依次点击「播放 full」「播放 hint」「停止播放」。',
    expected:
      '未加载完成前调用 startPlayback 为安全 no-op；就绪后 full 播放完整视频、hint 播放约 0.8s 短预览并均触发 onPlaybackStart，停止或播完触发 onPlaybackStop。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: 'contentFit 缩放模式切换',
    desc: '在 contain 与 cover 之间切换 contentFit，验证视觉裁剪差异及重加载事件。',
    action: '加载样例',
    steps:
      '1. 点击「加载样例」，待预览图加载完成。\n2. 点击「切换为 cover」「切换为 contain」，对比预览容器内的缩放表现与加载计数。',
    expected:
      'contain 完整显示画面（留白居中），cover 铺满整个容器；修改 contentFit 会触发重新加载（onLoadStart / onLoadComplete 计数递增）。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: 'isMuted 静音与默认长按手势',
    desc: '切换 isMuted 与 useDefaultGestureRecognizer，验证长按手势播放及属性变更打断播放。',
    action: '加载样例',
    steps:
      '1. 点击「加载样例」，待状态变为「可播放」。\n2. 长按预览画面观察开始播放，再切换「长按手势：关」后长按确认不再触发播放。\n3. 播放过程中切换「静音：开/关」或「长按手势」，确认当前播放停止并触发 onPlaybackStop。',
    expected:
      '默认静音且启用长按手势，长按视图开始播放；关闭手势后长按不触发；播放中修改 isMuted 或 useDefaultGestureRecognizer 会停止当前播放。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: '非法资源校验与 onLoadError 回调',
    desc: '验证空字段、网络 URI、带查询参数/片段的文件 URI、不存在的本地文件均触发 onLoadError。',
    action: '准备基准有效样例',
    steps:
      '1. 先点击「准备基准有效样例」填充本地路径，或直接点击下方各类非法资源测试按钮。\n2. 依次触发「空图片 URI」「空视频 URI」「网络 URI」「带查询参数」「带片段 #」「不存在的文件」，观察 onLoadError 文案与计数。',
    expected:
      '所有非法输入均触发 onLoadError 并返回可读的 error.message，且不触发 onLoadComplete。',
  },
  'F-04-002': {
    id: 'F-04-002',
    title: '错误状态恢复与空源清空',
    desc: '验证触发 onLoadError 后重新设置有效资源可正常恢复播放，置 null 后清空内容。',
    action: '先触发错误',
    steps:
      '1. 点击「先触发错误」加载非法网络 URI，确认状态变为「加载失败」。\n2. 点击「恢复有效样例」，确认画面重新加载成功并可点击「播放」验证。\n3. 点击「清空 source(null)」，确认视图清空并停止播放。',
    expected:
      '错误态之后重新赋予有效本地资源可正常触发 onLoadComplete 并恢复播放；赋予 null 后清空画面且不报错。',
  },
} satisfies Record<string, LivePhotoCaseSpec>;

export const methodCases: Readonly<Record<string, string>> = {
  LivePhotoView: 'F-02-001',
  'LivePhotoViewType#startPlayback': 'F-05-001',
  'LivePhotoViewType#stopPlayback': 'F-05-002',
  'LivePhotoView.isAvailable': 'F-01-001',
};

export const expoLivePhotoSections: LivePhotoSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与设备可用性',
    data: [livePhotoCases['F-01-001']],
  },
  {
    id: 'F-02',
    title: 'F-02 资源加载与路径格式',
    data: [livePhotoCases['F-02-001'], livePhotoCases['F-02-002']],
  },
  {
    id: 'F-03',
    title: 'F-03 播放控制与显示属性',
    data: [livePhotoCases['F-03-001'], livePhotoCases['F-03-002'], livePhotoCases['F-03-003']],
  },
  {
    id: 'F-04',
    title: 'F-04 非法资源与错误恢复',
    data: [livePhotoCases['F-04-001'], livePhotoCases['F-04-002']],
  },
  {
    id: 'F-05',
    title: 'F-05 独立播放命令',
    data: [
      {
        id: 'F-05-001',
        title: '开始播放实况照片',
        desc: '分别播放 full 与 hint，观察画面与开始事件。',
        action: '开始播放',
        expected: '开始事件计数增加，预览中可观察到播放。',
      },
      {
        id: 'F-05-002',
        title: '手动停止实况播放',
        desc: '播放内置照片后调用停止，核对停止事件与静态图。',
        action: '停止播放',
        expected: '收到停止事件，预览恢复静态照片。',
      },
    ],
  },
];
