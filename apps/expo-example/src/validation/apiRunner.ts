import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';
import { display, Fixtures, moduleFor } from './fixtures';
import { feature, assertResult, type PublicItem, type RunResult } from './publicTypes';
import { assetPreviewUris, checkAssetDescriptor, checkAssetProperty, checkLoadedAssets } from './assetChecks';

// Do not expose destructive actions on personal records or globally reset an app
// from a generated form. They need the dedicated disposable-record workflow.
const globalActions =
  /^(?:unregisterAllTasksAsync|deleteLegacyDocumentDirectoryAndroid|clearAllPreloadedSources|clearVideoCacheAsync|clearMemoryCache|clearDiskCache|clearStoredEntries|removeAllListeners|removeAllMessageListeners|removeAllContactsChangeListeners|removeOrientationChangeListeners|dismissAllNotificationsAsync|cancelAllScheduledNotificationsAsync|unregisterForNotificationsAsync|clearLogEntriesAsync|clearSharedPayloads|registerRootComponent|installOnUIRuntime|registerWebModule|polyfillWebCrypto|installWebGeolocationPolyfill)$/;
const privateOutput =
  /contacts|calendar|clipboard|tracking-transparency|media-library|location|app-integrity|auth-session|apple-authentication|eas-client|notification|secure-store|app-metrics|expo-constants|app-integrity/;
export function requirement(item: PublicItem) {
  const k = feature(item);
  if (item.entry === 'expo-dev-launcher' && k === 'loadApp')
    return '请用开发服务器切换用例确认要加载的项目。';
  if (globalActions.test(k))
    return '此接口会改变全局状态，请在隔离的测试宿主中验证，当前页面不直接调用。';
  if (
    /contacts|calendar|media-library/.test(item.entry) &&
    /^(?:create|update|delete|remove|add(?!ContactsChange)|edit|set|save|patch|write|share|presentCreate|presentForm)/.test(
      k
    )
  )
    return '只允许对专门创建的测试记录进行此操作，需要先准备独立的记录和回收流程。';
  if (item.entry === 'expo-sqlite' && /loadExtension|syncLibSQL/.test(k))
    return '需要应用编译时提供的扩展或专用同步数据库。';
  if (
    /updateURL|UpdateURL|updateRequestHeaders|UpdateRequestHeaders|setFakeAgeSignals|reloadAppAsync|reloadAsync/.test(
      k
    )
  )
    return '需独立调试构建和可控的重新启动环境。';
  if (
    /^(?:registerTaskAsync|unregisterTaskAsync|defineTask|startLocationUpdatesAsync|startGeofencingAsync|stopGeofencingAsync|stopLocationUpdatesAsync)$/.test(
      k
    )
  )
    return '需在应用入口定义测试任务并提供后台运行条件。';
  if (/sendSMSAsync|composeAsync/.test(k))
    return '仅可打开草稿，请在系统面板取消返回。不能据此判断实际发送。';
  if (/^@expo\/ui\/(swift-ui|jetpack-compose)/.test(item.entry))
    return '这是平台专用组件，请在匹配的原生宿主验证；鸿蒙端检查是否提供对应实现。';
  return '';
}
export function assertContract(item: PublicItem, result: any, args: unknown[]): boolean {
  const k = feature(item);
  if (item.kind === 'enum') {
    assertResult(
      typeof result === 'object' && result !== null && Object.keys(result).length > 0,
      '枚举为空或不可用'
    );
    return false;
  }
  if (/^(getBatteryLevelAsync|useBatteryLevel)$/.test(k)) {
    assertResult(
      typeof result === 'number' && (result === -1 || (result >= 0 && result <= 1)),
      '电量应为 -1 或 0 到 1'
    );
    return true;
  }
  if (k === 'getBatteryStateAsync' || k === 'useBatteryState') {
    assertResult([0, 1, 2, 3, 4].includes(result), '未知电池状态');
    return true;
  }
  if (k === 'getPowerStateAsync' || k === 'usePowerState') {
    assertResult(
      result &&
        typeof result.lowPowerMode === 'boolean' &&
        typeof result.batteryLevel === 'number' &&
        result.batteryLevel >= -1 &&
        result.batteryLevel <= 1 &&
        Number.isInteger(result.batteryState),
      '电源状态缺少有效的电量、充电状态或省电状态'
    );
    return true;
  }
  if (k.includes('Permissions') && !k.startsWith('use') && result !== undefined) {
    assertResult(
      ['undetermined', 'granted', 'denied'].includes(result?.status) &&
        result.granted === (result.status === 'granted') &&
        typeof result.canAskAgain === 'boolean',
      '授权响应字段不一致'
    );
    return true;
  }
  if (['getRandomBytes', 'getRandomBytesAsync'].includes(k)) {
    assertResult(
      result instanceof Uint8Array && result.length === args[0],
      '随机字节类型或长度错误'
    );
    return true;
  }
  if (k === 'getRandomValues') {
    assertResult(result === args[0], '应返回原数组');
    return true;
  }
  if (k === 'randomUUID' || k === 'v4') {
    assertResult(
      typeof result === 'string' &&
        /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(result),
      'UUID v4 格式错误'
    );
    return true;
  }
  if (
    k === 'digestStringAsync' &&
    args[0] === 'SHA-256' &&
    args[1] === 'abc' &&
    args.length === 2
  ) {
    assertResult(
      result === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
      'SHA-256 摘要不符'
    );
    return true;
  }
  if (k === 'aesDecryptAsync' && result instanceof Uint8Array) {
    assertResult(result.join(',') === '1,2,3,4', '解密与样本不一致');
    return true;
  }
  if (['getInstallationTimeAsync', 'getLastUpdateTimeAsync'].includes(k)) {
    assertResult(
      result instanceof Date && Number.isFinite(result.getTime()) && result.getTime() <= Date.now(),
      '时间无效'
    );
    return true;
  }
  if (k === 'getNetworkStateAsync') {
    assertResult(
      result && typeof result.type === 'string' && typeof result.isConnected === 'boolean',
      '网络状态缺少 type 或 isConnected'
    );
    return true;
  }
  if (k === 'getUptimeAsync') {
    assertResult(typeof result === 'number' && result >= 0, '运行时长为负');
    return true;
  }
  if (k === 'getLocales' || (k === 'getCalendars' && item.entry === 'expo-localization')) {
    assertResult(Array.isArray(result) && result.length > 0, '本地化数据为空');
    return true;
  }
  if (
    /^(?:is|can|has)[A-Z]/.test(k) &&
    /boolean/.test(item.sig ?? '') &&
    !item.sig?.includes('| null')
  ) {
    assertResult(typeof result === 'boolean', '预期布尔值');
    return true;
  }
  if (k === 'getBrightnessAsync' || k === 'getSystemBrightnessAsync') {
    assertResult(typeof result === 'number' && result >= 0 && result <= 1, '亮度范围错误');
    return true;
  }
  if (k === 'getCameraPermissionsAsync' || k === 'getMicrophonePermissionsAsync')
    throw new Error('权限接口没有返回数据');
  if (k === 'getBackgroundColorAsync') {
    assertResult(
      result === null || (typeof result === 'string' && /^#[0-9a-f]{6,8}$/i.test(result)),
      '背景色既非空值也非颜色字串'
    );
    return true;
  }
  if (item.key === 'Image.loadAsync' && result)
    assertResult(result.width > 0 && result.height > 0, '图片尺寸异常');
  return false;
}
export function expectedFor(item: PublicItem) {
  const k = feature(item);
  if (item.entry === 'expo-print' && k === 'printToFileAsync')
    return '返回有效的缓存 PDF。请求 Base64 时，返回内容与文件一致。';
  if (item.entry === 'expo-print' && k === 'printAsync')
    return '手动确认系统打印界面出现，并在取消后返回。';
  if (item.entry === 'expo-document-picker' && k === 'getDocumentAsync')
    return '成功时返回文件列表，取消时返回 canceled=true 和 assets=null。';
  if (item.entry === 'expo-video-thumbnails' && k === 'getThumbnailAsync')
    return '返回可预览的缩略图 URI、正数宽高和非空缓存文件。';
  if (item.entry === 'expo-asset' && item.key === 'useAssets')
    return 'Hook 返回已加载的资源数组，数量与输入一致，缓存图片可预览。';
  if (k === 'getBatteryLevelAsync' || k === 'useBatteryLevel')
    return '电量应位于 0 到 1，不可用时返回 -1。';
  if (k === 'getBatteryStateAsync' || k === 'useBatteryState')
    return '返回 BatteryState 枚举值，接入或移除充电器后观察变化。';
  if (k === 'getPowerStateAsync' || k === 'usePowerState')
    return '返回 batteryLevel、batteryState 和 lowPowerMode 三个字段。';
  if (k.includes('Permissions'))
    return '状态、granted 和 canAskAgain 一致。拒绝、允许和再次查询应与系统设置一致。';
  if (item.group === 22) return '订阅后触发对应系统事件，核对时间和负载。停止订阅后不再收到回调。';
  if (item.kind === 'hook') return '组件挂载时得到初始值，改变条件后检查更新，卸载后不再触发回调。';
  if (item.group === 24 || item.kind === 'prop')
    return '检查预览、属性切换、事件负载及卸载行为。无界面或回调缺失不能判定为通过。';
  if (item.kind === 'enum') return '枚举成员及对应值与公开声明一致。';
  if (item.kind === 'field' || item.kind === 'value' || item.kind === 'property')
    return '读取真实值，比较类型、可空性及重复读取时的状态。';
  if (k === 'getBackgroundColorAsync')
    return '读取根窗口颜色，返回 #RRGGBB 或 #AARRGGBB；未设置时允许 null。';
  if (k === 'setBackgroundColorAsync') return '设置后应能读回相同颜色，停止时恢复原色。';
  if (k === 'digestStringAsync')
    return 'SHA-256 的 abc 标准摘要应为 ba7816bf…f20015ad。其他输入需按算法和编码核对。';
  if (k.startsWith('getRandomBytes'))
    return '返回指定长度的 Uint8Array；负数或超出范围的输入应被拒绝。';
  if (k === 'isAvailableAsync') return '返回布尔值。false 表示当前平台不可用。';
  if (item.group === 31) return '资源释放后不再收到事件或继续占用设备。检查重复清理是否符合约定。';
  return '对照签名核对返回值、状态变化和错误信息。无明确断言时需人工判断。';
}

function member(api: any, key: string) {
  const names = key.split('.');
  const leaf = names.pop()!;
  const receiver = names.reduce((obj, k) => obj?.[k], api);
  return { receiver, leaf };
}

export async function runPublic(
  item: PublicItem,
  raw: any[],
  fx: Fixtures,
  expectError = false
): Promise<RunResult> {
  const { ctx } = fx;
  const api = moduleFor(item.entry);
  const k = feature(item);
  if (item.entry === 'expo-print' && k === 'selectPrinterAsync' && Platform.OS !== 'ios')
    throw new CaseConditionError('官网将 selectPrinterAsync 标为 iOS 专属。');
  if (
    globalActions.test(k) ||
    (requirement(item) &&
      !(/sendSMSAsync|composeAsync/.test(k) || item.entry.startsWith('@expo/ui/')))
  )
    throw new CaseConditionError(requirement(item));
  if (
    /(contacts|calendar|media-library)/.test(item.entry) &&
    item.key.includes('#') &&
    !item.key.startsWith('Query#')
  )
    throw new CaseConditionError('当前操作需要独立的测试记录。不会自动使用个人记录。');
  if (item.kind === 'class') {
    if (item.entry === 'expo-asset' && item.key === 'Asset') {
      const [descriptor] = await fx.value(raw);
      assertResult(descriptor && typeof descriptor.uri === 'string', '请填写带 URI 的 AssetDescriptor。');
      const instance = new api.Asset(descriptor);
      assertResult(instance instanceof api.Asset, '没有创建 Asset 实例。');
      checkAssetDescriptor(instance, descriptor);
      return { message: display(instance), checked: true, previewUris: assetPreviewUris([instance]) };
    }
    const instance = await fx.resource(item.key);
    assertResult(instance != null, '没有创建实例');
    return { message: '已创建 ' + item.key + ' · ' + display(Object.keys(instance).slice(0, 10)) };
  }
  let { receiver, leaf } = member(
    item.key.startsWith('ExpoGlobal.') ? { ExpoGlobal: globalThis.expo } : api,
    item.key
  );
  if (item.key.includes('#')) {
    receiver = await fx.resource(item.key.split('#')[0]!);
    leaf = k;
  }
  if (item.kind === 'event') {
    if (typeof receiver?.addListener !== 'function')
      throw new CaseConditionError('此对象没有提供可订阅的事件源');
    fx.retain(receiver.addListener(k, fx.event), 'remove');
    if (k === 'timeUpdate') receiver.timeUpdateEventInterval = 0.25;
    return { message: '已订阅 ' + k + '，操作播放器或触发系统事件后查看回调。' };
  }
  const kv = item.entry === 'expo-sqlite/kv-store';
  if (kv && (item.kind === 'static' || item.kind === 'method')) receiver = await fx.store();
  if (receiver == null || !(leaf in Object(receiver)))
    throw new CaseConditionError('当前包未提供 ' + item.key + '，请检查平台和原生模块版本。');
  const fn = receiver[leaf];
  if (['enum', 'value', 'property', 'field'].includes(item.kind)) {
    if (fn === undefined && !item.sig?.includes('undefined')) throw new Error('接口值为 undefined');
    const actual = privateOutput.test(item.entry)
      ? fn == null
        ? String(fn)
        : typeof fn + ' · 隐私字段已隐藏'
      : display(fn);
    if (item.entry === 'expo-print' && item.key === 'Orientation') {
      assertResult(fn?.portrait === 'portrait' && fn.landscape === 'landscape', '打印方向常量无效。');
      return { message: actual, checked: true };
    }
    if (item.entry === 'expo-print' && item.key.startsWith('Orientation.')) {
      assertResult(fn === leaf, '打印方向值与属性名不一致。');
      return { message: actual, checked: true };
    }
    if (item.entry === 'expo-asset' && item.kind === 'property') {
      checkAssetProperty(item, fn);
      return { message: actual, checked: true, previewUris: assetPreviewUris([receiver]) };
    }
    return { message: actual, checked: assertContract(item, fn, []) };
  }
  if (typeof fn !== 'function') throw new CaseConditionError('当前平台该成员不可调用');
  if (/^(?:getItem|setItem|deleteItem)/.test(k) && item.entry === 'expo-secure-store') {
    if (raw[0] !== '$key') throw new CaseConditionError('只能访问本次生成的临时键 $key');
    if (!k.startsWith('set')) await api.setItemAsync(fx.key, '鸿蒙 SDK 57');
    ctx.dispose(() => api.deleteItemAsync(fx.key));
  }
  if (item.entry.startsWith('expo-file-system')) {
    if (item.key.includes('#')) {
      if (/^(move|copy)/.test(k) && raw[0] !== '$outputFile')
        throw new CaseConditionError('目标必须使用临时文件 $outputFile');
      if (
        /^(rename|createFile|createDirectory)$/.test(k) &&
        (typeof raw[0] !== 'string' || !raw[0] || /[\\/:$%]|\.\./.test(raw[0]))
      ) {
        throw new Error('文件名不能包含分隔符、占位符或上级路径');
      }
    } else {
      if (/^(copy|move)Async$/.test(k) && (raw[0]?.from !== '$file' || raw[0]?.to !== '$copy'))
        throw new CaseConditionError('请使用临时源文件 $file 和目标 $copy');
      if (
        /^(deleteAsync|writeAsStringAsync|makeDirectoryAsync|createFileAsync)$/.test(k) &&
        !['$file', '$child', '$copy'].includes(raw[0])
      )
        throw new CaseConditionError('只允许修改用例的临时文件。');
      if (/download/i.test(k) && !['$copy', '$outputFile'].includes(raw[1]))
        throw new CaseConditionError('下载目标必须是测试目录中的临时文件。');
      if (/upload/i.test(k) && raw[1] !== '$file')
        throw new CaseConditionError('仅允许上传本次生成的示例文件。');
    }
  }
  if (
    item.entry === 'expo-sqlite' &&
    /^(open|delete)Database/.test(k) &&
    ![':memory:', '$dbName'].includes(raw[0])
  )
    throw new CaseConditionError('仅允许使用内存库和测试数据库');
  if (kv) {
    if (/^(?:get|remove|set|merge)Item/.test(k))
      raw = [fx.key, ...(/set|merge/i.test(k) ? [raw[1] ?? '{"sample":1}'] : [])];
    if (/getKeyByIndex/.test(k)) raw = [0];
  }
  if (k === 'getStepCountAsync' && raw.length === 0) raw = ['$yesterday', '$today'];
  if (/^(?:removeSubscription|remove\w*Listener)$/.test(k)) {
    const add = k === 'removeSubscription' ? 'addListener' : k.replace(/^remove/, 'add');
    if (typeof receiver[add] !== 'function')
      throw new CaseConditionError('请先在对应的订阅用例创建监听器');
    const sub = await receiver[add](fx.event);
    ctx.dispose(() => sub?.remove?.());
    raw = [sub];
  }
  if (item.entry === 'expo-modules-core' && k === 'select')
    raw = [{ harmony: 'harmony', default: 'default' }];
  if (
    item.entry === 'expo-router' &&
    item.key.startsWith('router.') &&
    /^(push|replace|navigate|dismissTo|prefetch)$/.test(k)
  )
    raw = ['/verification'];
  if (item.entry === 'expo-router' && k === 'setParams') raw = [{ probe: 'sample' }];
  if (item.entry === 'expo-sqlite' && k === 'withTransactionSync')
    raw = [() => receiver.runSync("INSERT INTO items(label) VALUES ('同步事务')")];
  if (
    raw.length < (item.min ?? 0) ||
    raw.some((x, i) => x === null && i < (item.min ?? 0) && !item.sig?.includes('null'))
  ) {
    throw new CaseConditionError('请填写缺少的参数。' + (item.args ?? []).join('、'));
  }
  const args = await fx.value(raw);
  if (!ctx.active()) throw new CaseConditionError('测试已停止');
  if (item.entry === 'expo-brightness' && k === 'setBrightnessAsync') {
    const old = await api.getBrightnessAsync();
    const follow =
      typeof api.isUsingSystemBrightnessAsync === 'function'
        ? await api.isUsingSystemBrightnessAsync()
        : false;
    ctx.dispose(() =>
      follow && typeof api.restoreSystemBrightnessAsync === 'function'
        ? api.restoreSystemBrightnessAsync()
        : api.setBrightnessAsync(old)
    );
  }
  if (item.entry === 'expo-system-ui' && k === 'setBackgroundColorAsync') {
    const old = await api.getBackgroundColorAsync();
    ctx.dispose(() => api.setBackgroundColorAsync(old));
  }
  if (item.entry === 'expo-screen-orientation' && /^lock/.test(k)) {
    const old = await api.getOrientationLockAsync();
    ctx.dispose(() => (old === 0 ? api.unlockAsync() : api.lockAsync(old)));
  }
  if (k === 'activateKeepAwakeAsync' || k === 'activateKeepAwake') ctx.dispose(() => api.deactivateKeepAwake(...args));
  if (k === 'preventScreenCaptureAsync') ctx.dispose(() => api.allowScreenCaptureAsync(...args));
  if (k === 'speak') ctx.dispose(() => api.stop());
  if (k === 'setNotificationHandler') ctx.dispose(() => api.setNotificationHandler(null));
  if (k === 'setBadgeCountAsync') {
    const old = await api.getBadgeCountAsync();
    ctx.dispose(() => api.setBadgeCountAsync(old));
  }
  if (item.entry === 'expo-sqlite' && k.startsWith('openDatabase') && raw[0] === '$dbName')
    ctx.dispose(() => api.deleteDatabaseAsync(args[0]));
  if (item.entry === 'expo-sqlite' && k.startsWith('deleteDatabase')) {
    if (raw[0] !== '$dbName') throw new CaseConditionError('仅删除本次创建的测试数据库');
    api.openDatabaseSync(args[0]).closeSync();
  }
  let result: any;
  try {
    result = await Reflect.apply(fn, receiver, args);
  } catch (error) {
    if (
      expectError &&
      /^(getRandomBytes|digestString|setOptions)/.test(k) &&
      error instanceof Error &&
      (error instanceof TypeError ||
        error instanceof RangeError ||
        /ERR_SPLASH_SCREEN_OPTIONS/.test(String((error as any).code)))
    ) {
      return { message: '已拒绝异常输入 · ' + error.message, checked: true };
    }
    throw error;
  }
  if (result?.remove && item.group === 22) fx.retain(result, 'remove');
  else if (result?.release && result !== receiver) fx.retain(result);
  else if (result?.closeAsync && result !== receiver) fx.retain(result, 'closeAsync');
  if (Array.isArray(result)) for (const child of result) if (child?.release) fx.retain(child);
  if (k === 'createContextAsync' && item.entry === 'expo-gl')
    ctx.dispose(() => api.GLView.destroyContextAsync(result));
  if (expectError) throw new Error('异常参数未被拒绝');
  if (item.entry === 'expo-print' && k === 'printToFileAsync' && Platform.OS !== 'web') {
    const { verifyPdf } = require('../expo-print/verifyPdf') as typeof import('../expo-print/verifyPdf');
    const pdf = await verifyPdf(result, args[0], ctx.dispose);
    return {
      message: display({ ...pdf, numberOfPages: pdf.numberOfPages ?? '接口未返回' }),
      checked: true,
    };
  }
  if (item.entry === 'expo-print' && k === 'printAsync')
    return { message: '已提交打印请求，请手动核对系统打印界面。' };
  if (item.entry === 'expo-print' && k === 'selectPrinterAsync') {
    assertResult(
      typeof result?.name === 'string' && result.name.length > 0 &&
        typeof result.url === 'string' && result.url.length > 0,
      '未返回打印机名称和 URL。'
    );
    return { message: display(result), checked: true };
  }
  if (item.entry === 'expo-document-picker' && k === 'getDocumentAsync') {
    const { verifyDocumentPickerResult } = require('../expo-document-picker/verifyResult') as
      typeof import('../expo-document-picker/verifyResult');
    const selection = result as import('expo-document-picker').DocumentPickerResult;
    const message = verifyDocumentPickerResult(selection, args[0], ctx.dispose);
    const summary = selection.canceled
      ? { canceled: true, assets: null }
      : {
          canceled: false,
          assets: selection.assets.map(({ name, mimeType, size, lastModified, uri }) => ({
            name, mimeType, size, lastModified, uri,
          })),
        };
    return { message: `${message}\n${display(summary)}`, checked: true };
  }
  if (item.entry === 'expo-video-thumbnails' && k === 'getThumbnailAsync') {
    assertResult(typeof result?.uri === 'string' && result.uri.length > 0, '缩略图 URI 为空。');
    const { File } = require('expo-file-system') as typeof import('expo-file-system');
    const file = new File(result.uri);
    ctx.dispose(() => {
      if (file.exists) file.delete();
    });
    assertResult(result.width > 0 && result.height > 0 && file.size > 0, '缩略图尺寸无效或文件为空。');
    return { message: display(result), checked: true, previewUris: [result.uri] };
  }
  if (item.entry === 'expo-asset') {
    if (item.key === 'Asset.loadAsync') {
      checkLoadedAssets(result, args[0]);
      return { message: display(result), checked: true, previewUris: assetPreviewUris(result) };
    }
    assertResult(result instanceof api.Asset, '未返回 Asset 实例。');
    if (item.key === 'Asset#downloadAsync') {
      const uri = result.localUri;
      assertResult(result === receiver && result.downloaded && uri, '下载后应返回带本地 URI 的原实例。');
      const again = await receiver.downloadAsync();
      assertResult(again === result && again.localUri === uri, '重复下载未复用本地路径。');
    } else if (item.key === 'Asset.fromURI') {
      assertResult(result.uri === args[0] && api.Asset.fromURI(args[0]) === result, 'URI 或实例复用不符。');
    } else if (item.key === 'Asset.fromMetadata') {
      const { name, type, width, height } = args[0];
      checkAssetDescriptor(result, { name, type, width, height });
      assertResult(typeof result.uri === 'string', '元数据返回的 URI 类型不符。');
    } else {
      assertResult(typeof result.uri === 'string' && result.uri.length > 0, '模块资源 URI 为空。');
      if (raw[0] === '$image' || raw[0] === '$assetIcon') {
        assertResult(result.width > 0 && result.height > 0 && result.type === 'png', '内置 PNG 的尺寸或类型无效。');
      }
    }
    return { message: display(result), checked: true, previewUris: assetPreviewUris([result]) };
  }
  let checked = assertContract(item, result, args);
  if (
    item.entry === 'expo-system-ui' &&
    k === 'setBackgroundColorAsync' &&
    typeof args[0] === 'string' &&
    /^#[0-9a-f]{6}$/i.test(args[0])
  ) {
    const actual = await api.getBackgroundColorAsync();
    assertResult(actual?.toLowerCase() === args[0].toLowerCase(), '背景色回读不一致');
    return { message: '读回 ' + actual + '，停止时恢复原色', checked: true };
  }
  if (item.entry === 'expo-secure-store' && /^(?:getItem|setItem|deleteItem)/.test(k)) {
    const actual = await api.getItemAsync(fx.key);
    const expected = k.startsWith('set') ? args[1] : k.startsWith('delete') ? null : '鸿蒙 SDK 57';
    assertResult(
      actual === expected && (!k.startsWith('get') || result === expected),
      '临时键读回与预期不一致'
    );
    return { message: '临时键操作及回读一致', checked: true };
  }
  if (
    item.entry === 'expo-sqlite' &&
    /^get(All|First)(Sync|Async)$/.test(k) &&
    String(args[0]) === 'SELECT * FROM items ORDER BY id'
  ) {
    const first = Array.isArray(result) ? result[0] : result;
    assertResult(first.label === '示例' && first.id === 1, '查询结果错误');
    checked = true;
  }
  if (item.group === 22)
    return { message: '已调用 ' + item.key + '。请观察回调记录，结束时点击停止。' };
  const message =
    privateOutput.test(item.entry) && !checked
      ? '返回类型 ' +
        (result === null
          ? 'null'
          : Array.isArray(result)
            ? '数组，长度 ' + result.length
            : typeof result) +
        '，内容已隐藏'
      : display(result);
  return { message: message ?? '调用结束', checked };
}
