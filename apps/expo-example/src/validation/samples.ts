import { feature, type PublicItem } from './publicTypes';

const fixed: Record<string, unknown[]> = {
  loadApp:['127.0.0.1:8081'],
  inspectEncodingAsync:['https://example.org/'],
  show:['示例错误详情'],

  fetch: ['https://example.org/', { method: 'GET' }],
  getRandomBytes: [32],
  getRandomBytesAsync: [32],
  getRandomValues: ['$bytes'],
  digestStringAsync: ['SHA-256', 'abc'],
  digest: ['SHA-256', '$abc'],
  aesEncryptAsync: ['$bytes', '$aes'],
  aesDecryptAsync: ['$sealed', '$aes'],
  'AESEncryptionKey.generate': [],
  'AESEncryptionKey.import': ['$keyBytes'],
  'AESSealedData.fromCombined': ['$combined'],
  'AESSealedData.fromParts': ['$iv', '$ciphertext', '$tag'],
  getItem: ['$key'],
  getItemAsync: ['$key'],
  setItem: ['$key', '鸿蒙 SDK 57'],
  setItemAsync: ['$key', '鸿蒙 SDK 57'],
  deleteItemAsync: ['$key'],
  'uuid.v5': ['Expo', '6ba7b810-9dad-11d1-80b4-00c04fd430c8'],
  requireNativeModule: ['ExpoBattery'],
  requireOptionalNativeModule: ['ExpoBattery'],
  requireNativeViewManager: ['ExpoCamera'],
  requireNativeView: ['ExpoCamera'],
  hasPlatformFeatureAsync: ['SystemCapability.ArkUI.ArkUI.Full'],
  Asset: [{ name: 'sample', type: 'png', uri: '$png', width: 160, height: 96 }],
  'Asset.fromModule': ['$image'],
  'Asset.fromURI': ['$png'],
  'Asset.loadAsync': [['$image']],
  'Asset.fromMetadata': [
    {
      name: 'sample',
      type: 'png',
      hash: 'fixture',
      scales: [1],
      uri: '$png',
      width: 160,
      height: 96,
      httpServerLocation: '/assets',
    },
  ],
  'Image.loadAsync': ['$image'],
  'Image.prefetch': ['$png'],
  'Image.generateBlurhashAsync': ['$png', [4, 3]],
  'Image.generateThumbhashAsync': ['$png'],
  'Image.configureCache': [{ diskCapacity: 10485760 }],
  'Image.getCachePathAsync': ['$key'],
  'Image.writeToCacheAsync': ['$png', '$key'],
  'Image.readFromCacheAsync': ['$key'],
  loadAsync: ['HarmonyTest', '$font'],
  isLoaded: ['AntDesign'],
  isLoading: ['AntDesign'],
  unloadAsync: ['HarmonyTest'],
  renderToImageAsync: ['Expo 57', { size: 24, color: '#1769AA' }],
  unstable_getMaterialSymbolSourceAsync: ['home', 24, '#1769AA'],
  'ImageManipulator.manipulate': ['$png'],
  manipulateAsync: ['$png', [{ resize: { width: 80 } }, { rotate: 90 }], { format: 'png' }],
  getThumbnailAsync: ['$video', { time: 50 }],
  createVideoPlayer: ['$movie'],
  createAudioPlayer: ['$movie'],
  createAudioPlaylist: [{ sources: ['$movie'] }],
  preload: ['$movie'],
  clearPreloadedSource: ['$movie'],
  setAudioModeAsync: [{ allowsRecording: false, playsInSilentMode: true }],
  setIsAudioActiveAsync: [true],
  setVideoCacheSizeAsync: [10485760],
  replace: ['$movie'],
  replaceAsync: ['$movie'],
  seekBy: [1],
  seekTo: [0.1],
  setPlaybackRate: [1.25],
  generateThumbnailsAsync: [[0, 0.1]],
  startRecordingAtTime: [1],
  recordForDuration: [2],
  setInput: ['$input'],
  scanFromURLAsync: ['$png', ['qr']],
  'Camera.scanFromURLAsync': ['$png', ['qr']],
  setBrightnessAsync: [0.4],
  setSystemBrightnessAsync: [0.5],
  setSystemBrightnessModeAsync: [1],
  setBackgroundColorAsync: ['#1769AA'],
  setStyle: ['dark'],
  setHidden: [true],
  setStatusBarHidden: [true],
  setStatusBarStyle: ['dark'],
  setVisibilityAsync: ['hidden'],
  supportsOrientationLockAsync: [3],
  lockAsync: [3],
  lockPlatformAsync: [{ screenOrientationConstantAndroid: 1 }],
  setOptions: [{ fade: true, duration: 300 }],
  impactAsync: ['medium'],
  notificationAsync: ['success'],
  performAndroidHapticsAsync: ['confirm'],
  preventScreenCaptureAsync: ['expo-lab'],
  allowScreenCaptureAsync: ['expo-lab'],
  activateKeepAwakeAsync: ['expo-lab'],
  deactivateKeepAwake: ['expo-lab'],
  setStringAsync: ['Expo Harmony 测试文本'],
  setUrlAsync: ['https://example.org/'],
  getImageAsync: [{ format: 'png' }],
  setImageAsync: ['$base64'],
  createURL: ['/verification', { queryParams: { from: 'demo' } }],
  parse: ['expoexample://case/demo?name=expo#result'],
  resolveScheme: [{ scheme: 'expoexample' }],
  canOpenURL: ['https://example.org/'],
  openURL: ['expoexample://verification'],
  addEventListener: ['url', '$event'],
  openBrowserAsync: ['https://example.org/'],
  mayInitWithUrlAsync: ['https://example.org/'],
  makeRedirectUri: [{ scheme: 'expoexample', path: 'auth' }],
  getRedirectUrl: ['auth'],
  issuerWithWellKnownUrl: ['https://example.org'],
  openAuthSessionAsync: ['https://example.org/', 'expoexample://auth'],
  getApplicationIconAsync: ['com.hoperun.expo.example'],
  openApplication: ['com.hoperun.expo.example'],
  startActivityAsync: ['ohos.settings.wifi'],
  shareAsync: ['$png', { mimeType: 'image/png' }],
  composeAsync: [{ subject: 'Expo 鸿蒙示例', body: '仅预览草稿，请取消返回。' }],
  sendSMSAsync: [[], 'Expo 测试草稿，请取消返回。'],
  speak: ['你好，鸿蒙。', { language: 'zh-CN', onDone: '$event', onError: '$event' }],
  printToFileAsync: [{ html: '<h1>Expo SDK 57</h1>' }],
  printAsync: [{ html: '<p>仅预览打印</p>' }],
  launchImageLibraryAsync: [{ mediaTypes: ['images'], allowsMultipleSelection: false }],
  launchCameraAsync: [{ quality: 0.5 }],
  getDocumentAsync: [{ multiple: false, copyToCacheDirectory: true }],
  authenticateAsync: [{ promptMessage: '验证当前设备的身份认证' }],
  getCurrentPositionAsync: [{ accuracy: 3 }],
  getLastKnownPositionAsync: [{ maxAge: 300000 }],
  watchPositionAsync: [{ accuracy: 3, timeInterval: 1000 }, '$event', '$failure'],
  watchHeadingAsync: ['$event', '$failure'],
  watchMotionActivityAsync: ['$event'],
  geocodeAsync: ['北京市天安门'],
  reverseGeocodeAsync: [{ latitude: 39.9087, longitude: 116.3975 }],
  setUpdateInterval: [500],
  getStepCountAsync: ['$yesterday', '$today'],
  watchStepCount: ['$event'],
  getNextTriggerDateAsync: [{ type: 'timeInterval', seconds: 60 }],
  scheduleNotificationAsync: [
    { identifier: '$key', content: { title: 'Expo 测试', body: '本地通知' }, trigger: null },
  ],
  setBadgeCountAsync: [1],
  setNotificationCategoryAsync: ['$key', [{ identifier: 'demo', buttonTitle: '确认' }]],
  setNotificationChannelAsync: ['$key', { name: '测试通知', importance: 3 }],
  setNotificationChannelGroupAsync: ['$key', { name: '测试分组' }],
  setNotificationHandler: [{ handleNotification: '$notificationHandler' }],
  setMinimumIntervalAsync: [900],
  registerTaskAsync: ['$task', { minimumInterval: 900 }],
  unregisterTaskAsync: ['$task'],
  defineTask: ['$task', '$event'],
  startLocationUpdatesAsync: ['$task', { accuracy: 3 }],
  startGeofencingAsync: [
    '$task',
    [{ identifier: 'sample', latitude: 39.91, longitude: 116.4, radius: 200 }],
  ],
  setExtraParamAsync: ['expoLab', 'sample'],
  readLogEntriesAsync: [60000],
  getTaskOptionsAsync: ['$task'],
  isTaskDefined: ['$task'],
  isTaskRegisteredAsync: ['$task'],
  'Link.resolveHref': [
    { pathname: '/case/[id]', params: { module: 'expo-image', id: 'F-01-001' } },
  ],
  registerDevMenuItems: [[{ name: 'Expo Lab', callback: '$event' }]],
  sendMessage: [{ type: 'demo', value: 57 }],
  setNativeBackEnabled: [true],
  setSharedStateValue: ['$key', 'example'],
  getSharedStateValue: ['$key'],
  deleteSharedState: ['$key'],
  addSharedStateListener: ['$key', '$event'],
  getContactsAsync: [{ pageSize: 1 }],
  getPagedContactsAsync: [{ pageSize: 1, pageOffset: 0 }],
  'Contact.getAll': [{ limit: 1 }],
  getEventsAsync: [[], '$yesterday', '$today'],
  getRemindersAsync: [[], null, '$yesterday', '$today'],
  getAssetsAsync: [{ first: 1 }],
  getAlbumAsync: ['Expo Lab'],
  getAlbumsAsync: [{ includeSmartAlbums: false }],
  getPhotoAssetsAsync: [{ first: 1 }],
  'Query.limit': [1],
  'Query.offset': [0],
  getInfoAsync: ['$file'],
  readAsStringAsync: ['$file'],
  readDirectoryAsync: ['$dir'],
  makeDirectoryAsync: ['$child'],
  deleteAsync: ['$file'],
  writeAsStringAsync: ['$file', '写入测试'],
  getContentUriAsync: ['$file'],
  copyAsync: [{ from: '$file', to: '$copy' }],
  moveAsync: [{ from: '$file', to: '$copy' }],
  createDownloadResumable: ['https://example.org/', '$copy', {}, '$event'],
  downloadAsync: ['https://example.org/', '$copy'],
  'File.downloadFileAsync': ['https://example.org/', '$outputFile'],
  'File.createDownloadTask': ['https://example.org/', '$outputFile'],
  'Paths.info': ['$file'],
  'Paths.join': ['$dir', 'a', 'b.txt'],
  'Paths.relative': ['$dir', '$file'],
  'Paths.normalize': ['file:///data/tmp/../demo.txt'],
  rename: ['新名称.txt'],
  move: ['$outputFile'],
  moveSync: ['$outputFile'],
  copy: ['$outputFile'],
  copySync: ['$outputFile'],
  createDirectory: ['child'],
  createFile: ['added.txt', 'text/plain'],
  readBytes: [3],
  writeBytes: ['$bytes'],
  write: ['测试文本'],
  slice: [1, 4],
  watch: ['$event'],
  openDatabaseAsync: [':memory:'],
  openDatabaseSync: [':memory:'],
  deserializeDatabaseAsync: ['$databaseBytes'],
  deserializeDatabaseSync: ['$databaseBytes'],
  backupDatabaseAsync: [{ sourceDatabase: '$db', destDatabase: '$db2' }],
  backupDatabaseSync: [{ sourceDatabase: '$db', destDatabase: '$db2' }],
  deleteDatabaseAsync: ['$dbName'],
  deleteDatabaseSync: ['$dbName'],
  deepEqual: [{ a: 1 }, { a: 1 }],
  addDatabaseChangeListener: ['$event'],
  setPosition: [1],
  getItemCount: [],
  attachAsync: ['items'],
  attachSync: ['items'],
  enableAsync: [true],
  enableSync: [true],
  applyChangesetAsync: ['$inverse'],
  applyChangesetSync: ['$inverse'],
  invertChangesetAsync: ['$changes'],
  invertChangesetSync: ['$changes'],
  'ImageManipulatorContext.resize': [{ width: 80 }],
  'ImageManipulatorContext.rotate': [90],
  'ImageManipulatorContext.flip': ['horizontal'],
  'ImageManipulatorContext.crop': [{ originX: 2, originY: 2, width: 50, height: 40 }],
  saveAsync: [{ format: 'png' }],
  'GLView.takeSnapshotAsync': ['$gl', { format: 'png', rect: { x: 0, y: 0, width: 1, height: 1 } }],
  'GLView.destroyContextAsync': ['$gl'],
  add: ['$movie'],
  insert: ['$movie', 0],
  skipTo: [0],
  remove: [0],
  useEvent: ['$emitter', 'demo'],
  useEventListener: ['$emitter', 'demo', '$event'],
  useAssets: [['$image']],
  useImage: ['$image'],
  useImageManipulator: ['$png'],
  useFonts: [{ ExpoExample: '$font' }],
  useAudioPlayer: ['$movie'],
  useAudioPlaylist: [{ sources: ['$movie'] }],
  useVideoPlayer: ['$movie'],
  useSharedState: ['$key', 'example'],
  useScreenshotListener: ['$event'],
  useKeepAwake: ['expo-hook'],
  useNativeState: [true],
  useFocusEffect: ['$focus'],
  useScrollToTop: ['$scrollRef'],
  useAuthRequest: [
    { clientId: 'expo-lab', redirectUri: 'expoexample://auth' },
    { authorizationEndpoint: 'https://example.org/authorize' },
  ],
  useAutoDiscovery: [null],
  useNetworkRequestObserver: [{}],
  useStoreReview: [],
};
const alternatives: Record<string, unknown[]> = {
  'Asset.fromModule': ['$assetIcon'],
  'Asset.loadAsync': [['$assetIcon', '$image']],
  useAssets: [['$assetIcon', '$image']],
  digestStringAsync: ['SHA-256', ''],
  getRandomBytes: [0],
  getRandomBytesAsync: [1024],
  parse: ['expoexample://'],
  createURL: ['/module/expo-image'],
  speak: ['第二段文本', { rate: 0.7 }],
  getCurrentPositionAsync: [{ accuracy: 5 }],
  getDocumentAsync: [{ multiple: true }],
  launchImageLibraryAsync: [{ mediaTypes: ['videos'] }],
  setBackgroundColorAsync: ['#FFE9AD'],
  setBrightnessAsync: [0.8],
  impactAsync: ['heavy'],
  notificationAsync: ['warning'],
  performAndroidHapticsAsync: ['no-haptics'],
  setUpdateInterval: [1000],
  setItem: ['$key', ''],
  setItemAsync: ['$key', ''],
  write: ['追加', { append: true }],
  readBytes: [0],
  setPlaybackRate: [0.5],
};
export const sampleFor = (item: PublicItem): unknown[] => {
  const k = feature(item);
  if (item.kind === 'event') return [];
  if (item.entry === 'expo/devtools') {
    if (['getDevToolsPluginClientAsync', 'useDevToolsPluginClient'].includes(k))
      return ['expo-example'];
    if (k === 'sendMessage') return ['example', { sample: 57 }];
    if (k.startsWith('addMessageListener')) return ['example', '$event'];
    if (k === 'setEnableLogging') return [false];
  }
  if (
    item.kind === 'enum' ||
    item.kind === 'field' ||
    item.kind === 'property' ||
    item.kind === 'value'
  )
    return [];
  if (item.key.startsWith('Paths.')) return fixed[item.key] ?? ['$file'];
  if (/^(stop|hasStarted)(Geofencing|LocationUpdates)/.test(k)) return ['$task'];
  if (k === 'addListener' && item.key.startsWith('VideoPlayer#')) return ['statusChange', '$event'];
  if (k === 'addListener' && item.key.startsWith('AudioPlayer#'))
    return ['playbackStatusUpdate', '$event'];
  if (/^add\w*Listener$/.test(k) && !fixed[k])
    return k === 'addListener' && !item.entry.startsWith('expo-sensors')
      ? ['demo', '$event']
      : ['$event'];
  if (/^(?:get|delete|dismiss|cancel)(?:Notification|ScheduledNotification)/.test(k) && item.min)
    return ['$key'];
  if (/^get(?:First|All|Each)(Sync|Async)$|^prepare(Sync|Async)$/.test(k))
    return ['SELECT * FROM items ORDER BY id', []];
  if (/^run(Sync|Async)$/.test(k)) return ['INSERT INTO items(label) VALUES (?)', '新记录'];
  if (/^exec(Sync|Async)$/.test(k)) return ["INSERT INTO items(label) VALUES ('新增')"];
  if (/^execute/.test(k)) return [];
  if (k.startsWith('with') && k.includes('Transaction')) return ['$transaction'];
  if (k === 'getItem' && item.entry.includes('kv-store')) return ['$key'];
  if (fixed[item.key] || fixed[item.key.replace('#', '.')])
    return (fixed[item.key] ?? fixed[item.key.replace('#', '.')])!;
  if (item.min === 0 || !item.min) return fixed[k] ?? [];
  return (
    fixed[k] ??
    (item.args ?? [])
      .slice(0, item.min)
      .map((a) =>
        /listener|callback|handler/i.test(a)
          ? '$event'
          : /^(id|key|identifier|taskName|tag|name)$/i.test(a)
            ? '$key'
            : /^(options|config|params|settings|filter)$/i.test(a)
              ? {}
              : /^(timestamp|startDate|endDate|date)$/i.test(a)
                ? '$today'
                : /^(url|uri|source|fileUri)$/i.test(a)
                  ? '$png'
                  : /^(index|time|offset|limit|count|duration|size|length)$/i.test(a)
                    ? 1
                    : null
      )
  );
};
export const alternateFor = (item: PublicItem) => alternatives[item.key] ?? alternatives[feature(item)];
export const actionNeedsReview = (item: PublicItem) =>
  /permission|contact|calendar|media-library|location|clipboard|authentication|notification|secure-store|expo-sms|mail-composer|sharing|print|linking|updates|web-browser|camera|screen-capture|audio|video|tracking|integrity|sensor|age-range|speech|brightness|background|task-manager|store-review/i.test(
    item.entry + ' ' + item.key
  );
