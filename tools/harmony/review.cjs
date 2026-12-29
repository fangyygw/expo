// Checked against SDK 57 source. Keep the match narrow so a new unsupported branch does not
// inherit another method's decision just because it happens to live in the same file.
const decisions = [
  // These checks describe the behavior of the migrated sources. In particular
  // a classified platform gap remains a limitation, not a device test pass.
  [
    'CalendarModule.ets',
    /ERR_CALENDAR_UNAVAILABLE/,
    '设备条件',
    '调用系统日历服务前先检查 SystemCapability.Applications.CalendarData 能力',
  ],
  [
    'CalendarModule.ets',
    /Reminders are only available on iOS/,
    '平台专属',
    '提醒事项为 iOS API，旧版 getCalendarsAsync(reminder) 拒绝执行',
  ],
  [
    'CalendarNextModule.ets',
    /ERR_UNAVAILABLE|getOccurrenceSync/,
    '功能受限',
    '事件对象不提供同步查询重复日程实例的接口',
  ],
  [
    'ContactsModule.ets',
    /ERR_CONTACTS_UNAVAILABLE/,
    '设备条件',
    '调用系统通讯录服务前先检查 SystemCapability.Applications.ContactsData 能力',
  ],
  [
    'DocumentPickerModule.ets',
    /ERR_DOCUMENT_PICKER_UNAVAILABLE/,
    '设备条件',
    '调用系统文件选择器前先检查 SystemCapability.FileManagement.UserFileService 能力',
  ],
  [
    'CameraModule.ets',
    /ERR_CAMERA_SCANNER_UNAVAILABLE.*ScanKit is not available/,
    '设备条件',
    '文件与系统扫码先检查 ScanBarcode 能力',
  ],
  [
    'CameraModule.ets',
    /^(?:this\.methods\.set|AsyncFunction)\('dismissScanner', async \(\): Promise<null> => null\);$/,
    '功能受限',
    'dismissScanner 直接返回，无法主动关闭系统扫码界面',
  ],
  [
    'CameraSurface.ets',
    /ERR_CAMERA_UNAVAILABLE.*No (camera|video) profiles available/,
    '设备条件',
    '当前场景必须同时有预览和拍照或录像配置',
  ],
  [
    'CellularModule.ets',
    /^(?:this\.methods\.set|AsyncFunction)\('allowsVoipAsync', async \(\): Promise<null> => null\);$/,
    '功能受限',
    '未查询运营商 VoIP 能力，返回 null',
  ],
  [
    'DeviceModule.ets',
    /ERR_UNAVAILABLE.*SafetyDetect unavailable/,
    '设备条件',
    '本地系统完整性检测需 API 18+ 且在 AGC 开通 Device Security 安全检测服务与签名 Profile',
  ],
  [
    'ImageLoader.ets',
    /ERR_IMAGE_SOURCE.*Unsupported image URI scheme/,
    '输入限制',
    '拒绝未受支持的图片 URI 协议',
  ],
  [
    'ImageManipulatorModule.ets',
    /ERR_IMAGE_MANIPULATOR_FLIP.*Unsupported flip type/,
    '参数校验',
    '翻转方向仅接受 horizontal 和 vertical',
  ],
  [
    'NativeImageManipulatorModule.harmony.ts',
    /this\.retained\.catch\(\(\) => \{\}\);/,
    '异常处理',
    '预保留 ImageRef 失败时延迟至 renderAsync await 处抛错，避免未处理 rejection',
  ],
  [
    'NativeImageManipulatorModule.harmony.ts',
    /^\(\) => \{\}$/,
    '清理',
    'release 阶段忽略已失败的预保留 ImageRef 释放回调',
  ],
  ['ImageModule.ets', /ERR_IMAGE_UNSUPPORTED.*SF Symbols/, '平台专属', '拒绝 iOS 的 sf 资源协议'],
  [
    'ExpoImage.harmony.tsx',
    /Unsupported image URI scheme/,
    '输入限制',
    '未匹配受支持协议的图片地址会抛错',
  ],
  [
    'LivePhotoView.harmony.tsx',
    /UnavailabilityError\('expo-live-photo', '(start|stop)Playback'\)/,
    '设备条件',
    '原生模块探测为不可用时拒绝启动或停止播放',
  ],
  [
    'LocationModule.ets',
    /ERR_LOCATION_UNAVAILABLE.*Cannot obtain (current|last known) location/,
    '运行错误',
    '当前位置和上次定位读取失败时转换系统异常并上报',
  ],
  [
    'LocationModule.ets',
    /ERR_LOCATION_UNAVAILABLE.*Failed to watch location/,
    '运行错误',
    '定位监听注册失败时报告错误，不能当作获得位置',
  ],
  [
    'LocationModule.ets',
    /ERR_LOCATION_HEADING_UNAVAILABLE.*Heading updates not available/,
    '设备条件',
    '方向传感器订阅失败时上报不可用',
  ],
  [
    'LocationModule.ets',
    /ERR_NO_GEOCODER.*Geocoder service is not available/,
    '设备条件',
    '地理编码和逆地理编码先检查系统服务可用性',
  ],
  [
    'LocationTasks.ets',
    /ERR_LOCATION_UNAVAILABLE.*GNSS geofencing is not supported/,
    '设备条件',
    '注册围栏时系统返回 801 表示设备不支持',
  ],
  [
    'ExpoModule.ets',
    /^public initializeModule\(\): void \{\}$/,
    '生命周期',
    '模块基类的默认初始化钩子，由 ModuleDefinition 覆盖',
  ],
  [
    'PrintRenderer.ets',
    /ERR_PRINT_UNAVAILABLE.*Print renderer unavailable/,
    '生命周期',
    '渲染 WebView 未挂载时无法打印',
  ],
  [
    'expo-router/overlay/src/head/ExpoHead.harmony.tsx',
    /^export function Head\(_props: PropsWithChildren\)/,
    '功能受限',
    'Head 在鸿蒙返回 null，不写入页面头信息',
  ],
  [
    'expo-router/overlay/src/toolbar/native.harmony.tsx',
    /^export function RouterToolbarItem\(_props: RouterToolbarItemProps\)/,
    '功能受限',
    '鸿蒙未渲染 RouterToolbarItem 原生视图',
  ],
  [
    'SensorBase.ets',
    /^protected onObservationStart\(\): void \{\}$/,
    '生命周期',
    '订阅开始的可选钩子由需要初始化状态的传感器覆写',
  ],
  [
    'VideoThumbnailsModule.ets',
    /ERR_VIDEO_THUMBNAIL_UNAVAILABLE/,
    '设备条件',
    '提取视频缩略图前先检查 SystemCapability.Multimedia.Media.AVImageGenerator 能力',
  ],
  [
    'VideoFrames.ets',
    /ERR_VIDEO_THUMBNAIL.*Remote video URLs are not supported/,
    '输入限制',
    '提取视频缩略图拒绝 HTTP 和 HTTPS 地址',
  ],
  [
    'expo-ui/overlay/src/community/bottom-sheet/BottomSheet.harmony.tsx',
    /^onStartShouldSetResponder: \(\) => true,$/,
    '手势',
    '启用拖动时，面板把手按下即接管手势',
  ],
  [
    'expo-ui/overlay/src/community/bottom-sheet/BottomSheet.harmony.tsx',
    /^onStartShouldSetResponder: \(\) => false,$/,
    '手势',
    '内容区保留子组件点击，移动超过阈值后才接管拖动',
  ],
  [
    '@expo/cli/src/run/harmony/resolveDevice.ts',
    /'NO_DEVICE', 'Device unavailable\. Use --device to select a connected device or an installed/,
    '设备条件',
    '指定的目标未匹配已连接设备或可启动的模拟器时报告错误',
  ],
  ['AssetModule.ets', /ERR_ASSET_URI/, '输入限制', '下载器支持包内资源及 HTTP(S)，其他 URI 会报错'],
  [
    'AudioRecorder.ets',
    /Audio input selection/,
    '设备条件',
    '指定输入设备需要 API 21+ 和 AudioSessionManager',
  ],
  [
    'AudioModule.harmony.ts',
    /this.stop\(\).catch/,
    '清理',
    '释放时异步停止，停止失败不会向调用者传播',
  ],
  ['CalendarNextModule.ets', /Reminders are only available on iOS/, '平台专属', '提醒事项为 iOS API，不能用事件读写代替'],
  [
    'MediaLibraryNextModule.ets',
    /Album\.(create|delete) is restricted by HarmonyOS PhotoAccessHelper|ERR_UNAVAILABLE/,
    '功能受限',
    'HarmonyOS 公开 PhotoAccessHelper 不支持非系统应用创建或删除用户相册',
  ],
  [
    'MediaLibraryNextModule.ets',
    /(getMediaSubtypes|getLivePhotoVideoUri|getIsInCloud|getOrientation) is only available on iOS/,
    '平台专属',
    'iOS 专属媒体元数据接口在 HarmonyOS 上按上游约定抛不可用错误',
  ],
  ['CameraScanner.ets', /ERR_CAMERA_BARCODE_TYPE/, '输入限制', '未映射的条码类型被拒绝'],
  ['CameraScanner.ets', /ScanKit is not available/, '设备条件', '扫描依赖 Scan Kit'],
  ['CameraSurface.ets', /Camera not found/, '设备条件', '没有与请求匹配的相机'],
  ['CameraSurface.ets', /ERR_CAMERA_COMMAND/, '参数校验', '未知视图命令'],
  ['PictureRef.harmony.ts', /not mounted/, '生命周期', '访问已卸载相机时失败'],
  [
    'CryptoModule.ets',
    /Digest algorithm/,
    '输入限制',
    '摘要支持 SHA-1、SHA-256、SHA-384、SHA-512 和 MD5',
  ],
  ['FileSystemModule.ets', /Symbolic links/, '输入限制', '递归复制拒绝符号链接'],
  [
    'ImagePickerModule.ets',
    /getPendingResultAsync/,
    '平台专属',
    '公开接口仅在 Android 恢复 Activity 结果，其他平台约定返回 null',
  ],
  ['LocationTasks.ets', /continuous location/, '设备条件', '持续定位依赖后台服务'],
  ['LocationTasks.ets', /GNSS geofence/, '设备条件', '围栏依赖 GNSS 能力'],
  [
    'MotionWatch.ets',
    /ERR_LOCATION_MOTION_UNAVAILABLE/,
    '功能受限',
    '静止和计步信号不可用时抛错，未实现完整运动分类',
  ],
  [
    'harmony.ts',
    /resolveExtraBuildDependenciesAsync/,
    '构建约定',
    'OHPM 依赖来自模块描述，没有额外的原生构建依赖清单',
  ],
  ['ExpoMedia.ets', /ERR_MEDIA_SOURCE/, '输入限制', '不接受播放器未识别的媒体 URI'],
  [
    'ExpoModule.ets',
    /^public (observe|onWant|onURL|destroy)\(/,
    '基类钩子',
    '由需要处理事件的具体模块重写',
  ],
  [
    'SharedObject.ets',
    /^public (onStartListeningToEvent|onStopListeningToEvent|sharedObjectDidRegister|deallocate)\(/,
    '基类钩子',
    '由需要处理事件或释放资源的共享对象子类重写',
  ],
  [
    'HarmonyPlayer.ts',
    /this.replaceAsync\(source\).catch/,
    '异常处理',
    '同步换源通过状态事件报告加载失败，异步入口另抛错误',
  ],
  ['NotificationScheduler.ets', /Unknown calendar/, '参数校验', '拒绝未知触发器'],
  ['NotificationScheduler.ets', /repeating timers/, '功能受限', '间隔重复要求 API 26 且至少一天'],
  [
    'NotificationScheduler.ets',
    /recurring calendar/,
    '功能受限',
    '复杂周期不能直接映射为系统重复提醒',
  ],
  ['PushManager.ets', /ERR_PUSH_UNAVAILABLE/, '设备条件', '接收远程通知需配置 Push Kit'],
  [
    'TopicSubscriptionModule.harmony.ts',
    /^(addListener|removeListeners):/,
    '功能受限',
    '没有 FCM 主题订阅实现，公开入口会报不可用',
  ],
  ['PrintRenderer.ets', /ERR_PRINT_BUSY/, '生命周期', '渲染器未挂载或正在工作'],
  [
    'ScreenOrientationModule.ets',
    /ERR_INVALID_ORIENTATION_LOCK/,
    '输入限制',
    '只接受已映射的方向锁',
  ],
  [
    'SecureStoreModule.ets',
    /No suitable biometric/,
    '设备条件',
    '受保护项需要已录入的生物识别方式',
  ],
  [
    'SharingModule.ets',
    /ERR_SHARING_UNAVAILABLE/,
    '设备条件',
    '系统分享需要设备支持 SystemCapability.Collaboration.SystemShare',
  ],
  [
    'ImagePickerModule.ets',
    /ERR_CAMERA_UNAVAILABLE.*Camera is not available/,
    '设备条件',
    '调用系统相机拍摄前先检查 SystemCapability.Multimedia.Camera.Core 能力',
  ],
  [
    'ImagePickerModule.ets',
    /ERR_MEDIA_LIBRARY_UNAVAILABLE.*Photo picker is not available/,
    '设备条件',
    '调用系统照片选择器前先检查 SystemCapability.FileManagement.PhotoAccessHelper.Core 能力',
  ],
  ['SMSModule.ets', /ERR_SMS_ATTACHMENT/, '功能受限', '不支持彩信附件'],
  [
    'SMSModule.ets',
    /ERR_SMS_UNAVAILABLE.*SMS service is not available/,
    '设备条件',
    '调用系统短信能力前检查设备是否支持短信服务',
  ],
  ['ExpoSQLite.cpp', /Unsupported SQLite operation/, '参数校验', '本地数据库分发器拒绝未知命令'],
  ['ExpoSQLite.harmony.ts', /local SQLite database/, '功能受限', '原生句柄操作需要本地连接'],
  ['ExpoSQLite.harmony.ts', /Use openDatabaseAsync/, '功能受限', '远程连接需要异步打开'],
  ['ExpoSQLite.harmony.ts', /Embedded libSQL/, '功能受限', '不支持嵌入式副本同步'],
  [
    'HarmonyRemote.ts',
    /^\(\) => \{\}/,
    '队列处理',
    '后续任务仅等待上一个请求结束，原始结果和错误返回给请求者',
  ],
  ['index.harmony.tsx', /onStartShouldSetResponder/, '交互约定', '底部面板拖动手柄主动接管触摸'],
  [
    'VideoSurface.ets',
    /ERR_VIDEO_PIP_UNAVAILABLE/,
    '设备条件',
    '画中画需要已挂载的视频表面及系统支持',
  ],
  [
    'WidgetsModule.ets',
    /LIVE_ACTIVITY_UNSUPPORTED|getInstances/,
    '平台专属',
    '未提供 Apple Live Activity，查询返回空列表',
  ],
  ['Harmony.ts', /named ability/, '构建约定', '命名 Ability 要求已有 module.json5'],
  [
    'harmonyJson.ts',
    /Unsupported JSON5 change/,
    '输入限制',
    '遇到无法保留原始结构的 JSON5 修改时中止写入',
  ],
];

function harmonySource(file) {
  return /\.harmony\.|\/harmony\/|\/harmony\w*\.(?:[jt]sx?|cjs)$/i.test(file);
}
function assessment(item) {
  if (!harmonySource(item.file)) return;
  const match = decisions.find(
    ([file, pattern]) => item.file.endsWith('/' + file) && pattern.test(item.detail)
  );
  if (match) return { category: match[2], note: match[3] };
}
// Attach the SDK 57 source review only to the exact Android names checked.
// New declarations must be reviewed separately, even in a previously reviewed library.
const declarations = [
  [
    'expo-age-range',
    'requestAgeSignalsAccessAsync setFakeAgeSignals',
    '平台差异',
    '使用鸿蒙未成年人保护信息，不能返回 Google Play 年龄信号或注入其测试结果',
  ],
  [
    'expo-application',
    'androidId getInstallReferrerAsync',
    '平台差异',
    '不生成 Android ID，也未接入 Play Install Referrer',
  ],
  [
    'expo-battery',
    'isBatteryOptimizationEnabledAsync',
    '行为受限',
    'JS 对缺少原生实现的设备返回 false，不能据此判断应用是否在省电白名单',
  ],
  [
    'expo-blur',
    'ExpoBlurTargetView',
    '行为受限',
    '使用 ExpoBlurView，未提供 Android 独立背景取样目标',
  ],
  [
    'expo-calendar',
    'accessLevel allowedAttendeeTypes allowedAvailabilities allowedReminders availability endTimeZone guestsCanInviteOthers guestsCanModify guestsCanSeeGuests isPrimary isSynced isVisible organizerEmail ownerAccount source',
    '字段缺口',
    'CalendarRecord 和 EventRecord 尚未映射这些账户、权限及事件属性',
  ],
  [
    'expo-calendar',
    'getOccurrenceSync instanceId originalId',
    '功能缺口',
    '支持写入重复规则，尚不能单独编辑序列中的一次事件',
  ],
  [
    'expo-calendar',
    'openEventInCalendar',
    '替代实现',
    'openInCalendar 转入 openEventInCalendarAsync，系统编辑入口要求 API 26',
  ],
  ['expo-cellular', 'allowsVoipAsync', '行为受限', '上游已弃用，当前没有运营商 VoIP 可用性查询'],
  [
    'expo-contacts',
    'addExtraName deleteExtraName getExtraNames updateExtraName',
    '字段缺口',
    '支持单个昵称，未支持多个附加姓名',
  ],
  [
    'expo-contacts',
    'getDepartment getIsFavourite getPhoneticCompanyName getThumbnail setDepartment setIsFavourite setPhoneticCompanyName',
    '字段缺口',
    '没有对应的分部门、收藏、公司读音和缩略图访问器',
  ],
  [
    'expo-contacts',
    'editWithForm presentFormAsync shareContactAsync writeContactToFileAsync',
    '功能缺口',
    '系统联系人选择器不覆盖编辑表单、分享和导出',
  ],
  [
    'expo-crypto',
    'combined combinedSize ivSize tagSize',
    '替代实现',
    '通过原生 ExpoCryptoAES.SealedData SharedObject 读取组合密文和长度',
  ],
  [
    'expo-device',
    'deviceYearClass getPlatformFeaturesAsync isSideLoadingEnabledAsync',
    '平台差异',
    '尚无与 Android 年份分类、特性列表和侧载状态相同的结果',
  ],
  [
    'expo-file-system',
    'ExponentFileSystem',
    '替代实现',
    'legacy/ExponentFileSystem.harmony.ts 通过 LegacyStorage 调用鸿蒙存储模块',
  ],
  [
    'expo-file-system',
    'createSAFFileAsync getContentUriAsync makeSAFDirectoryAsync readSAFDirectoryAsync requestDirectoryPermissionsAsync',
    '平台差异',
    'Android SAF 和 content URI 不直接映射到鸿蒙沙箱路径',
  ],
  [
    'expo-file-system',
    'pickDirectoryAsync',
    '功能缺口',
    '文件选择器可用，尚无可持续读写的外部目录授权对象',
  ],
  [
    'expo-image',
    'imageLoaded',
    '替代实现',
    'ExpoImage.harmony.tsx 从原生加载回调产生 JS 加载与显示事件',
  ],
  [
    'expo-location',
    'enableNetworkProviderAsync',
    '平台差异',
    'Android 网络定位服务设置弹窗没有直接映射',
  ],
  [
    'expo-maps',
    'ExpoGoogleMaps',
    '替代实现',
    'GoogleMapsView.harmony.tsx 将视图配置转到 HarmonyMaps，图层和事件需实机比对',
  ],
  ['expo-maps', 'ExpoGoogleStreetView', '功能缺口', '未接入 Google 街景'],
  [
    'expo-media-library',
    'CHANGE_LISTENER_NAME SortBy',
    '行为受限',
    '通过 mediaLibraryDidChange 和 Query.orderBy 处理部分行为，需核对外部变更和旧版排序',
  ],
  [
    'expo-media-library',
    'albumNeedsMigrationAsync getAssetContentUriAsync migrateAlbumIfNeededAsync',
    '平台差异',
    'Android 存储迁移及 content URI 不直接适用',
  ],
  [
    'expo-media-library',
    'createAlbumAsync deleteAlbumsAsync',
    '功能缺口',
    '仅能修改已有用户相册成员，尚未提供相册创建和删除',
  ],
  [
    'expo-modules-core',
    'callMethod',
    '替代实现',
    'C++ JSI ExpoModulesRuntime 直接调度原生方法',
  ],
  [
    'expo-modules-core',
    'saveAsync',
    '行为受限',
    '未提供 Android SavableTrait 的通用绑定，需在每个具体对象上核对保存能力',
  ],
  [
    'expo-notifications',
    'ExpoTopicSubscriptionModule subscribeToTopicAsync unsubscribeFromTopicAsync',
    '功能缺口',
    'Push Kit 客户端尚无 FCM 主题订阅实现',
  ],
  [
    'expo-screen-capture',
    'getPermissionsAsync requestPermissionsAsync',
    '替代实现',
    'ScreenCapture.ts 沿用默认权限响应，不能证明已触发截图事件',
  ],
  [
    'expo-sensors',
    'getStepCountAsync',
    '上游也受限',
    'Android PedometerModule.kt 对区间步数直接抛出 NotSupportedException',
  ],
  ['expo-sqlite', 'syncLibSQL', '功能缺口', '已提供远程异步直连，未提供嵌入式副本同步'],
  [
    '@expo/ui',
    'SwitchDefaultIconSize ToggleButtonIconSize ToggleButtonIconSpacing getMaterialColors isDynamicColorAvailable',
    '平台差异',
    'ArkUI 控件没有直接采用 Android Material 主题常量',
  ],
  [
    '@expo/ui',
    '__expo_ui_shared_object__ getValue setOnChange setValue setWorklet',
    '功能缺口',
    '尚未为 ExpoUI.ObservableState 和 WorkletCallback 建立完整绑定',
  ],
  [
    '@expo/ui',
    'onError onLoad onSlotEvent onValueChangeFinished',
    '行为受限',
    '原生 Control 仅注册 onValueChange 和 onPress，其他控件事件尚未逐一核验',
  ],
  [
    'expo-video',
    'audioMixingMode bufferOptions isExternalPlaybackActive scrubbingModeOptions seekTolerance',
    '功能缺口',
    '未完整实现混音、缓冲策略、外部播放和精细拖动选项',
  ],
  [
    'expo',
    'ExpoFetchModule _rawHeaders arrayBuffer bodyUsed cancel cancelStreaming redirected start startStreaming status statusText text unstable_createBlobData',
    '行为受限',
    'FetchModule.ets 基于 @ohos.net.http requestInStream 提供流式传输与取消；Blob 由 JS 侧构造，unstable_createBlobData 不适用',
  ],
];
function declarationReview(name, unresolved) {
  const pending = new Set(unresolved);
  const groups = [];
  for (const [pkg, keys, category, note] of declarations) {
    if (pkg !== name) continue;
    const matched = keys.split(' ').filter((key) => pending.delete(key));
    if (matched.length) groups.push({ category, note, keys: matched });
  }
  if (pending.size)
    groups.push({ category: '待复核', note: '新增声明尚未核对', keys: [...pending] });
  return groups;
}
module.exports = { harmonySource, assessment, declarationReview };
