export type Item = {
  id: string;
  title: string;
  desc: string;
};

export const expoVideoSections: { id: string; title: string; data: Item[] }[] = [
  {
    id: 'F-01',
    title: 'F-01 视频源',
    data: [
      { id: 'F-01-001', title: '加载本地样例', desc: '检查 sourceLoad、视频时长和轨道尺寸。' },
      {
        id: 'F-01-002',
        title: '加载网络视频',
        desc: '输入 HTTP(S) 地址和可选请求头，查看解码结果。',
      },
      { id: 'F-01-003', title: '异常源与恢复', desc: '验证非法协议被拒绝，再加载本地样例恢复。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 播放控制',
    data: [
      { id: 'F-02-001', title: '播放、暂停和跳转', desc: '检查播放进度、绝对跳转和相对跳转。' },
      { id: 'F-02-002', title: '循环、结束与重播', desc: '检查循环回到片头、播放结束事件和重播。' },
      {
        id: 'F-02-003',
        title: '静音、音量和倍速',
        desc: '观察播放属性变化，并验证非法音量保留旧值。',
      },
      {
        id: 'F-02-004',
        title: '媒体轨道与切源清理',
        desc: '核对音轨、字幕轨、轨道事件以及不存在的轨道 ID。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 视频视图',
    data: [
      {
        id: 'F-03-001',
        title: '控制栏与画面适配',
        desc: '切换原生控制栏及 contain、cover、fill，观察画面。',
      },
      { id: 'F-03-002', title: '进入与退出全屏', desc: '调用全屏方法，并显示原生全屏事件。' },
      {
        id: 'F-03-003',
        title: '画中画启动与停止',
        desc: '调用 startPictureInPicture 与 stopPictureInPicture，核对画中画事件。',
      },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 视频缩略图',
    data: [
      {
        id: 'F-04-001',
        title: '生成并预览缩略图',
        desc: '提取 0 秒和 1 秒的两帧，核对尺寸并预览。',
      },
    ],
  },
  {
    id: 'F-05',
    title: 'F-05 设备能力',
    data: [
      { id: 'F-05-001', title: '查询画中画支持', desc: '读取设备的画中画支持标记，核对布尔结果。' },
      {
        id: 'F-05-002',
        title: 'VideoAirPlayButton（iOS 专用）',
        desc: '验证 iOS 专用 AirPlay 按钮在 HarmonyOS 上明确提示条件不满足。',
      },
    ],
  },
  {
    id: 'F-06',
    title: 'F-06 播放器生命周期',
    data: [
      { id: 'F-06-001', title: 'createVideoPlayer', desc: '空视频源可以创建独立播放器，并读取播放器的初始状态。' },
      { id: 'F-06-002', title: 'VideoPlayer.replace', desc: '替换源后播放器进入 readyToPlay，视频时长大于 0。' },
      { id: 'F-06-003', title: 'VideoPlayer.release', desc: '可显式释放未绑定视图的独立播放器。' },
    ],
  },
  {
    id: 'F-07',
    title: 'F-07 视频缓存',
    data: [
      { id: 'F-07-001', title: 'getCurrentVideoCacheSize', desc: '返回非负整数，单位为字节。' },
      {
        id: 'F-07-002',
        title: 'setVideoCacheSizeAsync',
        desc: '在无活跃 VideoPlayer 时设置缓存上限并恢复默认 1 GB，核对调用成功与缓存字节状态。',
      },
      { id: 'F-07-003', title: 'clearVideoCacheAsync', desc: '清空视频缓存并核对清空后占用为 0 字节。' },
    ],
  },
  {
    id: 'F-08',
    title: 'F-08 自动验证',
    data: [
      { id: 'F-08-001', title: '播放器提取缩略图', desc: '从包内视频的不同时间点提取两帧并释放图像和播放器。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'isPictureInPictureSupported': 'F-05-001',
  'useVideoPlayer': 'F-01-001',
  'VideoPlayer#generateThumbnailsAsync': 'F-04-001',
  'VideoPlayer#pause': 'F-02-001',
  'VideoPlayer#play': 'F-02-001',
  'VideoPlayer#replaceAsync': 'F-01-001',
  'VideoPlayer#replay': 'F-02-002',
  'VideoPlayer#seekBy': 'F-02-001',
  'VideoView#enterFullscreen': 'F-03-002',
  'VideoView#exitFullscreen': 'F-03-002',
  'VideoView#startPictureInPicture': 'F-03-003',
  'VideoView#stopPictureInPicture': 'F-03-003',
  'VideoThumbnail#release': 'F-04-001',
  'createVideoPlayer': 'F-06-001',
  'VideoPlayer#replace': 'F-06-002',
  'VideoPlayer#release': 'F-06-003',
  'getCurrentVideoCacheSize': 'F-07-001',
  'setVideoCacheSizeAsync': 'F-07-002',
  'clearVideoCacheAsync': 'F-07-003',
};
