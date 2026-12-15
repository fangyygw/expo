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
      { id: 'F-01-002', title: '加载网络视频', desc: '输入 HTTP(S) 地址和可选请求头，查看解码结果。' },
      { id: 'F-01-003', title: '异常源与恢复', desc: '验证非法协议被拒绝，再加载本地样例恢复。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 播放控制',
    data: [
      { id: 'F-02-001', title: '播放、暂停和跳转', desc: '检查播放进度、绝对跳转和相对跳转。' },
      { id: 'F-02-002', title: '循环、结束与重播', desc: '检查循环回到片头、播放结束事件和重播。' },
      { id: 'F-02-004', title: '媒体轨道与切源清理', desc: '核对音轨、字幕轨、轨道事件以及不存在的轨道 ID。' },
      { id: 'F-02-003', title: '静音、音量和倍速', desc: '观察播放属性变化，并验证非法音量保留旧值。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 视频视图',
    data: [
      { id: 'F-03-001', title: '控制栏与画面适配', desc: '切换原生控制栏及 contain、cover、fill，观察画面。' },
      { id: 'F-03-002', title: '进入与退出全屏', desc: '调用全屏方法，并显示原生全屏事件。' },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 视频缩略图',
    data: [
      { id: 'F-04-001', title: '生成并预览缩略图', desc: '提取 0 秒和 1 秒的两帧，核对尺寸并预览。' },
    ],
  },
];
