import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  getMediaLibraryPermissionsAsync: 'F-01-001',
  getCameraPermissionsAsync: 'F-01-002',
  requestCameraPermissionsAsync: 'F-01-003',
  requestMediaLibraryPermissionsAsync: 'F-01-004',
  useCameraPermissions: 'F-01-005',
  useMediaLibraryPermissions: 'F-01-006',
  launchCameraAsync: 'F-02-001',
  launchImageLibraryAsync: 'F-02-002',
  getPendingResultAsync: 'F-02-003',
  CameraType: 'F-03-003',
  MediaTypeOptions: 'F-03-003',
  PermissionStatus: 'F-03-003',
  UIImagePickerControllerQualityType: 'F-03-003',
  UIImagePickerPreferredAssetRepresentationMode: 'F-03-003',
  UIImagePickerPresentationStyle: 'F-03-003',
  VideoExportPreset: 'F-03-003',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 权限与 Hooks',
    data: [
      {
        id: 'F-01-001',
        title: '查询相册权限',
        desc: '分别查询相册访问权限和仅写权限，比较授权状态与访问级别。',
      },
      {
        id: 'F-01-002',
        title: '查询相机权限',
        desc: '读取相机授权，对照系统设置核对状态和是否还能申请。',
      },
      {
        id: 'F-01-003',
        title: '请求相机权限',
        desc: '发起相机权限请求，允许或拒绝后核对返回的状态。',
      },
      {
        id: 'F-01-004',
        title: '请求相册权限',
        desc: '分别请求相册访问权限和仅写权限，观察授权提示及结果。',
      },
      {
        id: 'F-01-005',
        title: '相机权限 Hook',
        desc: '通过 Hook 查询和请求相机权限，观察状态是否随操作更新。',
      },
      {
        id: 'F-01-006',
        title: '相册权限 Hook',
        desc: '通过 Hook 查询和请求相册权限，核对状态与访问级别。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 拍摄、选择与恢复',
    data: [
      {
        id: 'F-02-001',
        title: '打开相机拍摄图片',
        desc: '打开相机拍摄测试照片，检查预览，再取消一次确认回显。',
      },
      {
        id: 'F-02-002',
        title: '打开相册选择图片',
        desc: '试一次单选编辑、一次多选和一次取消，核对预览及资源数量。',
      },
      {
        id: 'F-02-003',
        title: '读取待恢复的选择结果',
        desc: '查询选择器的待恢复结果，观察空结果或 Android 重建后的返回。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 授权响应断言与契约校验',
    data: [
      {
        id: 'F-03-001',
        title: '拍照授权查询',
        desc: '查询相机权限，核对授权状态、是否允许拍照和能否再次申请。',
      },
      {
        id: 'F-03-002',
        title: '相册授权查询',
        desc: '读取相册的授权状态，核对是否允许访问和能否再次申请。',
      },
      {
        id: 'F-03-003',
        title: '公开枚举与参数校验',
        desc: '校验 7 个公开枚举常量与非法参数错误码 ERR_INVALID_ARGUMENT。',
      },
    ],
  },
];
