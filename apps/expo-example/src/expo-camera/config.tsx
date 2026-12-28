import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  'CameraView.isAvailableAsync': 'F-01-001',
  'Camera.getCameraPermissionsAsync': 'F-01-002',
  'Camera.getMicrophonePermissionsAsync': 'F-01-003',
  'Camera.requestCameraPermissionsAsync': 'F-01-004',
  'Camera.requestMicrophonePermissionsAsync': 'F-01-005',
  useCameraPermissions: 'F-01-006',
  useMicrophonePermissions: 'F-01-007',
  'CameraView#getAvailablePictureSizesAsync': 'F-02-001',
  'CameraView#getAvailableLensesAsync': 'F-02-002',
  'CameraView#getSupportedFeatures': 'F-02-003',
  'CameraView#pausePreview': 'F-02-004',
  'CameraView#resumePreview': 'F-02-005',
  'CameraView#takePictureAsync': 'F-02-006',
  'CameraView.getAvailableVideoCodecsAsync': 'F-03-001',
  'CameraView#recordAsync': 'F-03-002',
  'CameraView#stopRecording': 'F-03-003',
  'CameraView#toggleRecordingAsync': 'F-03-004',
  'CameraView.launchScanner': 'F-04-001',
  'CameraView.dismissScanner': 'F-04-002',
  'CameraView.onModernBarcodeScanned': 'F-04-003',
  scanFromURLAsync: 'F-04-004',
  'PictureRef#savePictureAsync': 'F-05-001',
};
export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 权限与可用性',
    data: [
      { id: 'F-01-001', title: '检查相机可用性（Web / HarmonyOS）', desc: 'Web / HarmonyOS 查询相机可用状态；Android / iOS 上游未实现此方法，显示条件不满足。' },
      {
        id: 'F-01-002',
        title: '查询相机权限',
        desc: '读取相机权限，核对授权状态和是否可再次请求。',
      },
      {
        id: 'F-01-003',
        title: '查询麦克风权限',
        desc: '读取麦克风权限，核对授权状态和是否可再次请求。',
      },
      { id: 'F-01-004', title: '请求相机权限', desc: '处理相机权限提示后，查看实际授权状态。' },
      { id: 'F-01-005', title: '请求麦克风权限', desc: '处理麦克风权限提示后，查看实际授权状态。' },
      {
        id: 'F-01-006',
        title: '相机权限 Hook',
        desc: '用 Hook 查询和请求相机权限，核对页面状态变化。',
      },
      {
        id: 'F-01-007',
        title: '麦克风权限 Hook',
        desc: '用 Hook 查询和请求麦克风权限，核对页面状态变化。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 取景器与拍照',
    data: [
      {
        id: 'F-02-001',
        title: '查看可用照片尺寸',
        desc: '打开预览后读取支持的照片尺寸，核对宽高格式。',
      },
      { id: 'F-02-002', title: '读取可用镜头', desc: 'iOS / HarmonyOS 返回镜头标识列表；Android 上游未实现此方法，显示条件不满足。' },
      { id: 'F-02-003', title: '读取相机功能标记', desc: '查询独立扫描器和暂停录制两项能力。' },
      { id: 'F-02-004', title: '暂停取景预览', desc: '暂停后移动手机，对照画面是否停止更新。' },
      { id: 'F-02-005', title: '恢复取景预览', desc: '先暂停取景，再恢复并观察画面是否重新更新。' },
      {
        id: 'F-02-006',
        title: '拍摄照片和照片引用',
        desc: '分别拍成普通照片和照片引用，核对尺寸、预览及返回类型。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 录像和编码',
    data: [
      { id: 'F-03-001', title: '查看录像编码', desc: 'iOS / HarmonyOS 返回可用视频编码标识列表；Android 上游未实现此方法，显示条件不满足。' },
      { id: 'F-03-002', title: '录制短视频', desc: '录制三秒测试视频，检查返回的文件并试播。' },
      {
        id: 'F-03-003',
        title: '手动停止录像',
        desc: '录像开始后手动停止，核对最终视频是否可播放。',
      },
      {
        id: 'F-03-004',
        title: '暂停并继续录像',
        desc: '按顺序暂停、继续、停止，核对操作计数和最后的视频。',
      },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 系统扫描与图片扫码',
    data: [
      {
        id: 'F-04-001',
        title: '打开系统扫码器',
        desc: '打开系统扫码页，扫描测试二维码或取消返回。',
      },
      {
        id: 'F-04-002',
        title: '关闭系统扫码器（iOS 专用）',
        desc: '在 iOS 打开扫码器并定时关闭；Android / HarmonyOS 系统扫码页自动关闭，显示条件不满足。',
      },
      {
        id: 'F-04-003',
        title: '监听独立扫码回调',
        desc: '注册扫码事件后打开扫码页，核对二维码回调。',
      },
      {
        id: 'F-04-004',
        title: '识别内置二维码',
        desc: '读取内置二维码 PNG，核对识别类型与固定内容。',
      },
    ],
  },
  {
    id: 'F-05',
    title: 'F-05 照片引用',
    data: [
      {
        id: 'F-05-001',
        title: '保存照片引用',
        desc: '拍摄照片引用并导出，核对尺寸、Base64 和预览。',
      },
    ],
  },
  {
    id: 'F-06',
    title: 'F-06 原有组合场景',
    data: [
      {
        id: 'F-06-001',
        title: '拍照引用和扫码',
        desc: '从取景画面拍照并导出，再切换测试二维码观察回调次数。',
      },
      {
        id: 'F-06-002',
        title: '取景器属性与实时扫码',
        desc: '切换前后摄像头、缩放、手电筒和实时扫码，观察画面与事件。',
      },
    ],
  },
  {
    id: 'F-07',
    title: 'F-07 原有接口断言',
    data: [
      { id: 'F-07-001', title: '相机硬件检测（Web / HarmonyOS）', desc: 'Web / HarmonyOS 返回布尔值；Android / iOS 上游未实现此方法，显示条件不满足。' },
      { id: 'F-07-002', title: '摄像头授权响应', desc: '查询摄像头权限，核对状态和授权字段。' },
      { id: 'F-07-003', title: '麦克风授权响应', desc: '查询麦克风权限，核对状态和授权字段。' },
    ],
  },
];
