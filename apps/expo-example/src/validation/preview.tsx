import React, { useEffect, useRef, useState } from 'react';
import { Image as RNImage, Text, View } from 'react-native';
import { PlayerActions, RecorderActions, releaseCapture } from './PreviewMedia';
import { ActionButton, ActionRow, Note, Panel } from '../ui';
import { CaseConditionError } from '../registry';
import { display, Fixtures, moduleFor } from './fixtures';
import { feature, type PublicItem } from './publicTypes';
import { assetPreviewUris, checkLoadedAssets } from './assetChecks';

export function PublicAssetImages({
  uris,
  onError,
}: {
  uris: readonly string[];
  onError: (error: Error) => void;
}) {
  const { Image } = moduleFor('expo-image');
  return uris.map((uri, index) => (
    <Image
      key={uri + ':' + index}
      accessibilityLabel={`资源预览 ${index + 1}`}
      style={{ width: '100%', height: 180 }}
      contentFit="contain"
      source={{ uri }}
      onError={({ error }: { error: string }) => onError(new Error(error || '图片预览加载失败。'))}
    />
  ));
}

export function isVisual(item: PublicItem) {
  const root = item.key.split(/[#@]/)[0];
  return (
    item.group === 24 ||
    item.kind === 'prop' ||
    (item.kind === 'method' &&
      [
        'Image',
        'CameraView',
        'VideoView',
        'GLView',
        'LivePhotoView',
        'ContactAccessButton',
      ].includes(root!)) ||
    item.entry === '@expo/html-elements' ||
    (item.entry.startsWith('@expo/ui') &&
      /^[A-Z]/.test(item.key) &&
      item.kind !== 'enum' &&
      !item.entry.endsWith('/modifiers'))
  );
}
export function customProps(item: PublicItem, alt = false): Record<string, unknown> {
  const key = item.key.split(/[#@]/)[0];
  const prop = item.key.split('@')[1];
  const color = alt ? '#ED692E' : '#1769AA';
  const templates: Record<string, Record<string, unknown>> = {
    Image: { source: '$image', contentFit: alt ? 'cover' : 'contain', transition: alt ? 350 : 0 },
    ImageBackground: { source: '$image', contentFit: alt ? 'cover' : 'contain' },
    CameraView: {
      facing: alt ? 'front' : 'back',
      mode: /#(recordAsync|toggleRecordingAsync|stopRecording)$/.test(item.key)
        ? 'video'
        : 'picture',
      zoom: alt ? 0.3 : 0,
      mute: true,
    },
    VideoView: {
      nativeControls: true,
      contentFit: alt ? 'cover' : 'contain',
      allowsPictureInPicture: true,
    },
    LivePhotoView: {
      source: { photoUri: '$png', pairedVideoUri: '$video' },
      isMuted: true,
      contentFit: alt ? 'cover' : 'contain',
    },
    SymbolView: {
      name: { harmony: alt ? 'star_fill' : 'house_fill' },
      size: alt ? 48 : 32,
      tintColor: color,
    },
    LinearGradient: {
      colors: alt ? ['#FFDA96', '#DE4F38'] : ['#98E1F0', '#1557B0'],
      start: { x: 0, y: 0 },
      end: { x: alt ? 0 : 1, y: 1 },
    },
    MeshGradientView: {
      columns: 2,
      rows: 2,
      colors: [color, '#29A9B4', '#F4BF53', '#F95B7D'],
      points: [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      smoothsColors: alt,
    },
    BlurView: { intensity: alt ? 85 : 20, tint: alt ? 'dark' : 'light' },
    GlassView: { glassEffectStyle: alt ? 'clear' : 'regular', tintColor: color },
    GlassContainer: { spacing: alt ? 18 : 8 },
    StatusBar: { style: alt ? 'light' : 'dark', hidden: false },
    NavigationBar: { style: alt ? 'light' : 'dark' },
    Checkbox: { value: alt, color },
    Switch: { value: alt },
    Slider: { value: alt ? 0.8 : 0.25, min: 0, max: 1 },
    TextInput: { defaultValue: alt ? '示例 B' : 'Expo', placeholder: '输入文字' },
    Button: { label: alt ? '另一种状态' : '点击测试' },
    Picker: { selectedValue: alt ? 1 : 0, enabled: true },
    Collapsible: { label: '播放设置', isOpen: alt },
    BottomSheet: {
      isPresented: false,
      snapPoints: [alt ? 'full' : 'half'],
      showDragIndicator: true,
    },
    ListItem: { supportingText: alt ? '已下载' : '等待下载' },
    Icon: { name: { harmony: alt ? 'star_fill' : 'house_fill' }, size: alt ? 44 : 32, color },
    VectorIcon: { family: 'Ionicons', name: alt ? 'star' : 'home', size: 32, color },
    SegmentedControl: { values: ['左', '右'], selectedIndex: alt ? 1 : 0 },
    DateTimePicker: { value: '$today', mode: alt ? 'time' : 'date' },
    Link: { href: '/verification' },
    WebView: { source: { html: '<h2>Expo Harmony</h2>' } },
    DomWebView: { source: { html: '<p>SDK 57</p>' } },
    'HarmonyMaps.View': {
      cameraPosition: {
        coordinates: { latitude: 39.909, longitude: 116.397 },
        zoom: alt ? 10 : 13,
      },
    },
  };
  const initial = { ...templates[key!] };
  if (!prop) return initial;
  const values: Record<string, unknown> = {
    blurRadius: alt ? 12 : 0,
    tintColor: key === 'SymbolView' || alt ? color : null,
    tint: initial.tint ?? color,
    contentColor: color,
    selectionHandleColor: color,
    underlineColorAndroid: color,
    animationSpec: { effect: { type: alt ? 'bounce' : 'pulse' }, repeatCount: 2 },
    buttonOptions: { showPlayPause: !alt, showBottomBar: !alt },
    contentFit: alt ? 'cover' : 'contain',
    placeholder: key === 'TextInput' ? (alt ? '输入名称' : '输入文字') : '$image',
    placeholderContentFit: alt ? 'cover' : 'contain',
    cachePolicy: alt ? 'disk' : 'none',
    priority: alt ? 'high' : 'low',
    transition: alt ? 450 : 0,
    resizeMode: alt ? 'cover' : 'contain',
    decodeFormat: alt ? 'rgb' : 'argb',
    recyclingKey: alt ? 'b' : 'a',
    fadeDuration: alt ? 300 : 0,
    source: key === 'Image' || key === 'ImageBackground' ? (alt ? null : '$image') : initial.source,
    style: { height: alt ? 210 : 146, borderRadius: alt ? 20 : 0 },
    facing: alt ? 'front' : 'back',
    flash: alt ? 'on' : 'off',
    zoom: alt ? 0.5 : 0,
    mode: alt ? 'video' : 'picture',
    ratio: alt ? '16:9' : '4:3',
    videoQuality: alt ? '720p' : '480p',
    barcodeScannerSettings: { barcodeTypes: ['qr'] },
    autofocus: alt ? 'on' : 'off',
    surfaceType: alt ? 'textureView' : 'surfaceView',
    size: alt ? 42 : 24,
    weight: alt ? 'bold' : 'regular',
    intensity: alt ? 80 : 25,
    spacing: alt ? 16 : 4,
    locations: alt ? [0.2, 0.8] : [0, 1],
    colorScheme: alt ? 'dark' : 'light',
    value: key === 'TextInput' ? (alt ? '编辑 B' : '编辑 A') : (initial.value ?? alt),
    selectedValue: alt ? 1 : 0,
    enabled: !alt,
    textStyle: { fontSize: alt ? 22 : 15, color },
    labelStyle: { fontSize: alt ? 20 : 14, color },
    colors: initial.colors ?? [color, alt ? '#FEBB5B' : '#84D9F5'],
    snapPoints: [alt ? 'full' : 'half'],
    contentPadding: alt ? 32 : 12,
    containerColor: alt ? '#FFEDD9' : '#E2F4FF',
    scrimColor: alt ? 'rgba(13,31,46,0.72)' : 'rgba(13,31,46,0.25)',
    selection: { start: 0, end: alt ? 2 : 1 },
    placeholderTextColor: color,
    cursorColor: color,
    selectionColor: color,
    step: alt ? 0.25 : 0.1,
    min: alt ? 0.2 : 0,
    max: alt ? 2 : 1,
    fullscreenOptions: { enable: !alt },
    contentPosition:
      key === 'VideoView' ? { dx: alt ? 12 : 0, dy: 0 } : alt ? 'top left' : 'center',
    pictureSize: alt ? '1280x720' : '640x480',
    videoBitrate: alt ? 4000000 : 1800000,
    selectedLens: alt ? 'front' : 'back',
    poster: '$image',
    modifiers: [],
    name: initial.name,
    supportingText: initial.supportingText,
    leading: alt ? '02' : '01',
    trailing: alt ? '完成' : '›',
    active: !alt,
    matchContents: alt,
    seedColor: color,

    fallback: '暂未提供对应系统符号',
    label: alt ? '示例 B' : '示例 A',
    title: alt ? '标题 B' : '标题 A',
    color,
    backgroundColor: color,
    accessibilityLabel: '公开接口示例',
    testID: 'api-preview',
    borderRadius: alt ? 22 : 4,
  };
  if (!/^on[A-Z]/.test(prop) && prop !== 'player') {
    if (prop === 'name' && initial.name !== undefined) return initial;
    if (item.options?.length) initial[prop] = item.options[alt ? item.options.length - 1 : 0];
    else if (Object.prototype.hasOwnProperty.call(values, prop) && values[prop] !== undefined)
      initial[prop] = values[prop];
    else if (item.sig?.includes('boolean')) initial[prop] = alt;
    else if (item.sig?.includes('number')) initial[prop] = alt ? 2 : 1;
    else if (item.sig?.includes('string')) initial[prop] = alt ? 'Expo B' : 'Expo A';
    else if (!Object.prototype.hasOwnProperty.call(initial, prop))
      initial[prop] =
        /^(is|can|allow|should|enable|disable|show|has|use|hide|muted|active|autoplay|loop|nativeControls|disabled|hidden|checked|multiple|readonly|selected)/i.test(
          prop
        )
          ? alt
          : null;
  }
  return initial;
}
type Run = {
  item: PublicItem;
  fx: Fixtures;
  args: any[];
  props: Record<string, any>;
  onResult: (message: string) => void;
  onError: (e: unknown) => void;
};
export class ApiBoundary extends React.Component<
  { onError: (err: unknown) => void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? (
      <Note>组件加载失败。请检查下方错误，调整参数后重新运行。</Note>
    ) : (
      this.props.children
    );
  }
}
function getTarget(item: PublicItem) {
  const api = moduleFor(item.entry);
  const key = item.key.split(/[#@]/)[0]!;
  const Target = key.split('.').reduce((obj: any, name) => obj?.[name], api);
  if (!Target) throw new CaseConditionError('平台未提供 ' + key);
  return Target;
}
function HookBody({ run }: { run: Run }) {
  const { item, args } = run;
  const useTarget = getTarget(item);
  if (typeof useTarget !== 'function') throw new CaseConditionError('当前包未提供该 Hook');
  const value = useTarget(...args);
  const assetHook = item.entry === 'expo-asset' && item.key === 'useAssets';
  const loadedAssets = assetHook ? value?.[0] : undefined;
  const assetError = assetHook ? value?.[1] : undefined;
  const count = useRef(0);
  const [refresh, setRefresh] = useState(0);
  const sensitive =
    /contacts|calendar|location|notification|auth-session|clipboard|media-library|tracking/.test(
      item.entry
    );
  const playerKind =
    item.key === 'useVideoPlayer'
      ? 'video'
      : item.key === 'useAudioPlayer'
        ? 'audio'
        : item.key === 'useAudioPlaylist'
          ? 'playlist'
          : undefined;
  const recorder = item.key === 'useAudioRecorder';
  const summary =
    playerKind || recorder
      ? { id: value?.id, status: value?.status, duration: value?.duration }
      : item.key === 'useNativeState'
        ? value?.get?.()
        : value;
  const content =
    sensitive && !/Permission/.test(item.key)
      ? '返回类型 ' + typeof value + '，已隐藏内容'
      : display(summary);
  useEffect(() => {
    if (assetHook) {
      if (assetError) run.onError(assetError);
      else if (loadedAssets !== undefined) {
        try {
          checkLoadedAssets(loadedAssets, args[0]);
          run.onResult('已加载 ' + loadedAssets.length + ' 项资源，请核对图片预览。');
        } catch (error) {
          run.onError(error);
        }
      }
      return;
    }
    run.onResult('已挂载 ' + item.key + '，请核对实时返回值及变化');
  }, [args, assetError, assetHook, item.key, loadedAssets, run.onError, run.onResult]);
  const previous = useRef(content);
  useEffect(() => {
    if (previous.current === content) return;
    previous.current = content;
    if (!/^useAudio/.test(item.key))
      run.fx.ctx.report(item.key + ' · 返回值变化 · ' + content.slice(0, 180));
  }, [content, item.key, run.fx]);
  const permission = item.key.includes('Permission') && Array.isArray(value);
  const HookVideo = item.key === 'useVideoPlayer' ? moduleFor('expo-video').VideoView : null;
  async function permissionAction(index: number) {
    try {
      const result = await value[index]();
      run.fx.ctx.report(
        (index === 2 ? '查询权限' : '申请权限') +
          ' · ' +
          display({
            status: result?.status,
            granted: result?.granted,
            canAskAgain: result?.canAskAgain,
          })
      );
    } catch (error) {
      run.onError(error);
    }
  }
  return (
    <Panel eyebrow="Hook" title={item.key}>
      <Text selectable>{content}</Text>
      {Array.isArray(loadedAssets) && (
        <PublicAssetImages uris={assetPreviewUris(loadedAssets)} onError={run.onError} />
      )}
      {HookVideo && (
        <HookVideo
          player={value}
          style={{ width: '100%', height: 190 }}
          nativeControls
          onFirstFrameRender={() => run.fx.ctx.report('onFirstFrameRender · 首帧')}
        />
      )}
      {playerKind && <PlayerActions run={run} player={value} kind={playerKind} />}
      {recorder && <RecorderActions run={run} recorder={value} />}
      <Note>
        渲染次数 {++count.current} · 手动刷新 {refresh}
      </Note>
      <ActionRow>
        <ActionButton label="重新渲染" onPress={() => setRefresh((n) => n + 1)} />
        {permission && typeof value[2] === 'function' && (
          <ActionButton label="重新查询" onPress={() => void permissionAction(2)} />
        )}
        {permission && typeof value[1] === 'function' && (
          <ActionButton
            label="申请权限"
            tone="secondary"
            onPress={() => void permissionAction(1)}
          />
        )}
        {item.key === 'useNativeState' && typeof value?.set === 'function' && (
          <ActionButton
            label="修改自动更新的值"
            onPress={() => {
              const old = value.get();
              value.set(
                typeof old === 'boolean'
                  ? !old
                  : typeof old === 'number'
                    ? old + 1
                    : String(old) + '!'
              );
            }}
          />
        )}
        {item.key === 'useEvent' || item.key === 'useEventListener' ? (
          <ActionButton
            label="发出事件"
            onPress={() => {
              try {
                args[0].emit(args[1] ?? 'demo', refresh + 1);
                setRefresh((n) => n + 1);
              } catch (error) {
                run.onError(error);
              }
            }}
          />
        ) : null}
      </ActionRow>
    </Panel>
  );
}
function AudioHook({ run }: { run: Run }) {
  const api = moduleFor('expo-audio');
  const player = api.useAudioPlayer(run.args[0]);
  const lastSample = useRef(0);
  const onSample = React.useCallback(
    (sample: any) => {
      if (Date.now() - lastSample.current < 500) return;
      lastSample.current = Date.now();
      run.fx.ctx.report(
        '音频采样 · ' +
          sample.channels.length +
          ' 声道 · ' +
          (sample.channels[0]?.frames.length ?? 0) +
          ' 帧'
      );
    },
    [run.fx]
  );
  return (
    <>
      <PlayerActions run={run} player={player} kind="audio" />
      <HookBody
        run={{
          ...run,
          args: [player, ...(run.item.key === 'useAudioSampleListener' ? [onSample] : [])],
        }}
      />
    </>
  );
}
function RecorderHook({ run }: { run: Run }) {
  const api = moduleFor('expo-audio');
  const recorder = api.useAudioRecorder(api.RecordingPresets.HIGH_QUALITY);
  return (
    <>
      <RecorderActions run={run} recorder={recorder} />
      <HookBody run={{ ...run, args: [recorder] }} />
    </>
  );
}
function PlaylistHook({ run }: { run: Run }) {
  const api = moduleFor('expo-audio');
  const playlist = api.useAudioPlaylist(run.args[0]);
  return (
    <>
      <PlayerActions run={run} player={playlist} kind="playlist" />
      <HookBody run={{ ...run, args: [playlist] }} />
    </>
  );
}
function HookPreview({ run }: { run: Run }) {
  if (run.item.key === 'useAudioRecorderState') return <RecorderHook run={run} />;
  if (run.item.key === 'useAudioPlaylistStatus') return <PlaylistHook run={run} />;
  if (['useAudioPlayerStatus', 'useAudioSampleListener'].includes(run.item.key))
    return <AudioHook run={run} />;
  if (run.item.key === 'useSQLiteContext') {
    const { SQLiteProvider } = moduleFor('expo-sqlite');
    return (
      <SQLiteProvider databaseName=":memory:">
        <HookBody run={run} />
      </SQLiteProvider>
    );
  }
  return <HookBody run={run} />;
}
// The universal TextInput accepts an ObservableState, not a string prop.
function ControlledText({
  api,
  props,
  inputRef,
}: {
  api: any;
  props: any;
  inputRef: React.RefObject<any>;
}) {
  const value = api.useNativeState(String(props.value ?? props.defaultValue ?? ''));
  return React.createElement(api.TextInput, { ...props, ref: inputRef, value });
}
function Preview({ run }: { run: Run }) {
  const { item, fx } = run;
  const key = item.key.split(/[#@]/)[0]!;
  const api = moduleFor(item.entry);
  const Target = getTarget(item);
  const ref = useRef<any>(null);
  const [changes, change] = useState<Record<string, any>>({});
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [hits, hit] = useState(0);
  const [recording, setRecording] = useState(false);
  const [photo, setPhoto] = useState('');
  const [captureBusy, setCaptureBusy] = useState(false);
  const [input, setInput] = useState('');
  const [symbolIndex, chooseSymbol] = useState(-1);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [lastValue, setLastValue] = useState('');
  const p = { ...run.props, ...changes };
  const prop = item.key.split('@')[1];
  const event = prop && /^on[A-Z]/.test(prop) ? prop : undefined;
  const camera = key === 'CameraView',
    video = key === 'VideoView',
    image = key === 'Image' || key === 'ImageBackground';
  const isUI = item.entry === '@expo/ui';
  const icon = key === 'SymbolView' || (isUI && key === 'Icon');
  const isView = /^(CameraView|Image|VideoView|LivePhotoView|GLView|ContactAccessButton)$/.test(
    key
  );
  const requested = item.kind === 'method' ? feature(item) : '';
  const callArgs = (method: string, defaults: any[] = []) =>
    method === requested && run.args.length ? run.args : defaults;
  const patch = (next: Record<string, any>) => change((old) => ({ ...old, ...next }));
  const report = React.useCallback(
    (name: string, ...values: any[]) => {
      if (!fx.ctx.active()) return;
      if (event === name) hit((n) => n + 1);
      const payload = values[0]?.nativeEvent ?? values[0];
      const hidden =
        /barcode|contact|clipboard|location|photo|camera|paste|address|coordinate/i.test(name) ||
        /contacts|clipboard|maps|location/.test(item.entry) ||
        Boolean(run.props.secureTextEntry);
      const info = hidden || payload == null ? '已触发' : display(payload).slice(0, 240);
      fx.ctx.report(name + ' · ' + info);
    },
    [fx, event, item.entry, run.props.secureTextEntry]
  );
  const callback =
    (name: string) =>
    (...values: any[]) =>
      report(name, ...values);
  const listen = (...list: string[]) => {
    for (const name of list) p[name] = callback(name);
  };
  const load =
    (name: string) =>
    (...values: any[]) => {
      setReady(true);
      report(name, ...values);
    };
  const failure = (name: string) => (err: any) => {
    setReady(false);
    setCameraBusy(false);
    report(name, err);
    const body = err?.nativeEvent ?? err;
    run.onError(new Error(name + ' · ' + (body?.message ?? body?.error ?? display(body))));
  };
  if (isView || (isUI && key === 'TextInput')) p.ref = ref;
  if (event) listen(event);
  if (camera) {
    p.onCameraReady = load('onCameraReady');
    p.onMountError = failure('onMountError');
    listen('onAvailableLensesChanged');
    if (prop === 'barcodeScannerSettings' || event === 'onBarcodeScanned')
      listen('onBarcodeScanned');
  }
  if (image) {
    listen('onLoadStart', 'onLoadEnd', 'onDisplay');
    p.onLoad = load('onLoad');
    p.onError = failure('onError');
  }
  if (video) {
    p.onFirstFrameRender = load('onFirstFrameRender');
    listen(
      'onFullscreenEnter',
      'onFullscreenExit',
      'onPictureInPictureStart',
      'onPictureInPictureStop'
    );
  }
  if (key === 'LivePhotoView') {
    listen('onLoadStart', 'onPreviewPhotoLoad', 'onPlaybackStart', 'onPlaybackStop');
    p.onLoadComplete = load('onLoadComplete');
    p.onLoadError = failure('onLoadError');
  }
  if (key === 'Button' || key === 'ListItem' || (icon && isUI)) listen('onPress');
  if (['Switch', 'Slider', 'Checkbox', 'Picker'].includes(key)) {
    const field = key === 'Picker' ? 'selectedValue' : 'value';
    p.onValueChange = (next: any) => {
      const val = next?.nativeEvent?.value ?? next?.nativeEvent ?? next;
      patch({ [field]: val });
      setLastValue(display(val));
      report('onValueChange', val);
    };
    if (item.entry === 'expo-checkbox') listen('onChange');
  }
  if (key === 'SegmentedControl') {
    p.onChange = (ev: any) => {
      const index = ev?.nativeEvent?.selectedSegmentIndex;
      if (typeof index === 'number') patch({ selectedIndex: index });
      report('onChange', ev);
    };
    listen('onValueChange');
  }
  if (key === 'DateTimePicker') {
    p.onChange = (ev: any, date?: Date) => {
      if (date) patch({ value: date });
      report('onChange', date ?? ev);
    };
  }
  if (key === 'TextInput') {
    p.onChangeText = (next: string) => {
      setInput(next);
      report('onChangeText', next);
    };
    listen('onFocus', 'onBlur', 'onSubmitEditing');
  }
  if (key === 'Collapsible')
    p.onOpenChange = (isOpen: boolean) => {
      patch({ isOpen });
      report('onOpenChange', isOpen);
    };
  if (key === 'BottomSheet')
    p.onDismiss = () => {
      patch({ isPresented: false });
      report('onDismiss');
    };
  if (key === 'GLView')
    p.onContextCreate = (gl: any) => {
      try {
        gl.clearColor(0.06, 0.47, 0.82, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.endFrameEXP();
        setReady(true);
        report('onContextCreate', gl.contextId);
      } catch (error) {
        run.onError(error);
      }
    };
  if (key === 'ProcessingView')
    p.sketch = (canvas: any) => {
      canvas.draw = () => canvas.background(36, 120, 180);
    };
  if (
    /^(Image|ImageBackground|CameraView|VideoView|GLView|WebView|DomWebView|LivePhotoView|LinearGradient|MeshGradientView|BlurView|GlassView|ProcessingView|HarmonyMaps.View)$/.test(
      key
    )
  )
    p.style = [{ width: '100%', height: 196 }, p.style];
  if (
    item.entry.startsWith('expo-router') &&
    !['Link', 'VectorIcon', 'Badge', 'Label'].includes(key)
  )
    throw new CaseConditionError('此组件需要独立路由布局，请使用对应的导航场景。');
  if (prop && !event && p[prop] === null)
    throw new CaseConditionError('请在属性 JSON 中为 ' + prop + ' 填写适用于该组件的值。');
  const symbols = ['house_fill', 'star_fill', 'heart_fill'];
  if (icon && symbolIndex >= 0) p.name = { harmony: symbols[symbolIndex] };
  if (key === 'SymbolView' && typeof p.fallback !== 'object')
    p.fallback = <Text>{p.fallback ?? '该设备未提供此符号'}</Text>;
  const children: React.ReactNode[] = [];
  if (
    item.entry === '@expo/html-elements' ||
    ['Text', 'Link', 'ListItem'].includes(key) ||
    (key === 'Button' && !p.label)
  )
    children.push('HarmonyOS · 示例 57');
  if (key === 'Picker' && Target.Item) {
    for (const [i, label] of ['标准', '高清', '原始'].entries())
      children.push(React.createElement(Target.Item, { key: i, label, value: i }));
  }
  if (key === 'FieldGroup' && Target.Section)
    children.push(
      React.createElement(
        Target.Section,
        { key: 1, title: '视频偏好' },
        <Text>清晰度 · 自动</Text>,
        <Text>声音 · 开启</Text>
      )
    );
  if (key === 'BottomSheet') {
    children.push(
      <View key="sheet">
        <Text>点击遮罩、使用返回手势或点击下方按钮。</Text>
        <ActionButton label="收起面板" onPress={() => patch({ isPresented: false })} />
      </View>
    );
  }
  if (/^(Column|Row|ScrollView|Host|List|Collapsible|RNHostView|ImageBackground)$/.test(key)) {
    for (let i = 0; i < (key === 'ScrollView' ? 12 : 2); i++)
      children.push(
        <Text
          key={i}
          style={{ padding: 8, color: '#12334B', backgroundColor: i % 2 ? '#E1E9F6' : '#D5F4E9' }}>
          示例 {i + 1}
        </Text>
      );
    if (key === 'ScrollView') p.style = [{ height: 156 }, p.style];
  }
  if (key === 'ListItem') {
    if (prop === 'leading') p.leading = <Text>{p.leading}</Text>;
    if (prop === 'trailing') p.trailing = <Text>{p.trailing}</Text>;
  }
  const element =
    isUI && key === 'TextInput' && p.value != null ? (
      <ControlledText api={api} props={p} inputRef={ref} />
    ) : (
      React.createElement(Target, p, ...children)
    );
  const wrapper =
    isUI && api.Host && key !== 'Host'
      ? React.createElement(api.Host, { matchContents: true }, element)
      : element;
  async function command(name: string, args: any[] = callArgs(name)) {
    const capture = name === 'takePictureAsync' || name === 'recordAsync';
    if (capture && captureBusy) return;
    if (capture) setCaptureBusy(true);
    try {
      if (!ref.current || typeof ref.current[name] !== 'function')
        throw new CaseConditionError('等待组件就绪，或平台未提供 ' + name);
      if (name === 'recordAsync') {
        if (!p.mute && !(await api.Camera.getMicrophonePermissionsAsync()).granted)
          throw new CaseConditionError(
            '有声录像需先授予麦克风权限，可将 mute 设为 true 录制静音视频。'
          );
        if (!fx.ctx.active()) return;
        setRecording(true);
      }
      fx.ctx.report(name + ' · 已调用');
      const result = await ref.current[name](...args);
      if (capture && result?.uri) releaseCapture(run, result.uri);
      if (!fx.ctx.active()) return;
      if (capture && !result?.uri) throw new Error('未收到拍摄文件 URI');
      if (name === 'takePictureAsync') setPhoto(result.uri);
      const detail = capture
        ? name === 'takePictureAsync'
          ? result.width + ' × ' + result.height
          : '已收到录像文件'
        : display(result);
      fx.ctx.report(name + ' · 返回 ' + detail);
      run.onResult(name + ' · ' + detail);
    } catch (error) {
      run.onError(error);
    } finally {
      if (capture && fx.ctx.active()) {
        setCaptureBusy(false);
        setRecording(false);
      }
    }
  }
  const startVideo = () =>
    void command('recordAsync', [
      { maxDuration: 8, ...(run.item.key.endsWith('#recordAsync') ? run.args[0] : {}) },
    ]);
  function switchCamera(values: Record<string, any>) {
    if (captureBusy || cameraBusy) return;
    // The native session reopens only when the lens changes. Mode switches
    // keep the existing preview, so there is no second onCameraReady.
    if (values.facing) {
      setReady(false);
      setCameraBusy(true);
    }
    patch(values);
  }
  useEffect(() => {
    if (ready) setCameraBusy(false);
  }, [ready]);
  useEffect(() => {
    if (!recording) return;
    const instance = ref.current;
    let live = true;
    fx.ctx.dispose(() => {
      if (live && instance) instance.stopRecording();
    });
    return () => {
      live = false;
    };
  }, [recording, fx]);
  return (
    <Panel eyebrow="交互测试" title="实时预览">
      <View style={{ minHeight: 56, backgroundColor: '#EFF4F8', padding: 4 }}>
        {mounted && wrapper}
      </View>
      {event && (
        <Note>
          {event} · {hits ? '实际收到 ' + hits + ' 次回调' : '等待回调，尚未验证此事件'}
        </Note>
      )}
      {isView && <Note>{ready ? '已收到就绪回调' : '等待就绪或其他视图事件'}</Note>}
      {lastValue !== '' && <Note>控件当前值 {lastValue}</Note>}
      {camera && (
        <>
          <Note>
            {p.facing === 'front' ? '前置' : '后置'} ·{' '}
            {p.mode === 'video' ? (p.mute ? '静音录像' : '有声录像') : '拍照'} ·
            仅保存本次临时文件，结束用例时清理。
          </Note>
          <ActionRow>
            <ActionButton
              label="切换镜头"
              disabled={captureBusy || cameraBusy}
              onPress={() => switchCamera({ facing: p.facing === 'front' ? 'back' : 'front' })}
            />
            <ActionButton
              label={p.mode === 'video' ? '切到拍照' : '切到录像'}
              disabled={captureBusy || cameraBusy}
              onPress={() => switchCamera({ mode: p.mode === 'video' ? 'picture' : 'video' })}
            />
            {p.mode === 'video' ? (
              <ActionButton
                label={recording ? '停止录像' : '开始录像'}
                disabled={!ready && !recording}
                onPress={recording ? () => void command('stopRecording') : startVideo}
              />
            ) : (
              <ActionButton
                label="拍照"
                disabled={!ready || captureBusy}
                onPress={() =>
                  void command('takePictureAsync', callArgs('takePictureAsync', [{ quality: 0.8 }]))
                }
              />
            )}
          </ActionRow>
          <ActionRow>
            {recording && (
              <ActionButton
                label="暂停或继续录像"
                onPress={() => void command('toggleRecordingAsync')}
              />
            )}
            <ActionButton
              label="暂停预览"
              disabled={captureBusy}
              tone="secondary"
              onPress={() => void command('pausePreview')}
            />
            <ActionButton
              label="恢复预览"
              disabled={captureBusy}
              tone="secondary"
              onPress={() => void command('resumePreview')}
            />
          </ActionRow>
          {photo !== '' && (
            <RNImage
              source={{ uri: photo }}
              style={{ width: '100%', height: 136 }}
              resizeMode="contain"
              onLoad={() => report('拍照文件已解码')}
              onError={failure('拍照文件加载失败')}
            />
          )}
        </>
      )}
      {video && (
        <>
          <PlayerActions run={run} player={p.player} kind="video" />
          <ActionRow>
            {[
              'enterFullscreen',
              'exitFullscreen',
              'startPictureInPicture',
              'stopPictureInPicture',
            ].map((name, i) => (
              <ActionButton
                key={name}
                label={['全屏', '退出全屏', '画中画', '关闭画中画'][i]!}
                disabled={i > 1 && !p.allowsPictureInPicture}
                tone="secondary"
                onPress={() => void command(name)}
              />
            ))}
          </ActionRow>
        </>
      )}
      {requested &&
        !(
          camera &&
          [
            'takePictureAsync',
            'recordAsync',
            'toggleRecordingAsync',
            'stopRecording',
            'pausePreview',
            'resumePreview',
          ].includes(requested)
        ) &&
        !video && (
          <ActionButton label={'调用 ' + requested} onPress={() => void command(requested)} />
        )}
      {icon && (
        <>
          <Note>
            符号 {display(p.name)} · 尺寸 {p.size}
          </Note>
          <ActionRow>
            {['首页', '收藏', '喜欢'].map((label, i) => (
              <ActionButton key={label} label={label} onPress={() => chooseSymbol(i)} />
            ))}
          </ActionRow>
        </>
      )}
      {key === 'TextInput' && isUI && (
        <>
          <Note>已输入 {input.length} 个字符</Note>
          <ActionRow>
            {['focus', 'blur', 'clear', 'isFocused'].map((name, i) => (
              <ActionButton
                key={name}
                label={['聚焦', '失焦', '清空', '查询焦点'][i]!}
                onPress={() => void command(name)}
              />
            ))}
          </ActionRow>
        </>
      )}
      {key === 'BottomSheet' && (
        <ActionButton label="打开底部面板" onPress={() => patch({ isPresented: true })} />
      )}
      {isUI && (
        <ActionRow>
          <ActionButton
            label={mounted ? '卸载组件' : '重新挂载'}
            tone="secondary"
            onPress={() => setMounted((m) => !m)}
          />
          {('disabled' in p ||
            ['Button', 'Switch', 'Checkbox', 'Slider', 'Icon'].includes(key)) && (
            <ActionButton
              label={p.disabled ? '启用' : '禁用'}
              tone="secondary"
              onPress={() => patch({ disabled: !p.disabled })}
            />
          )}
        </ActionRow>
      )}
    </Panel>
  );
}
export const MountedPreview = React.memo(function MountedPreview({ run }: { run: Run }) {
  return (
    <ApiBoundary onError={run.onError}>
      {run.item.kind === 'hook' ? <HookPreview run={run} /> : <Preview run={run} />}
    </ApiBoundary>
  );
});
export type MountedRun = Run;
export async function preparePreview(
  item: PublicItem,
  fx: Fixtures,
  args: any[],
  props: Record<string, any>
) {
  const key = item.key.split(/[#@]/)[0];
  if (key === 'VideoView') props.player = await fx.resource('VideoPlayer');
  if (item.key === 'useAudioRecorder' && !args.length)
    args = [moduleFor('expo-audio').RecordingPresets.HIGH_QUALITY];
  if (
    ['useAudioPlayerStatus', 'useAudioSampleListener', 'useAudioPlaylistStatus'].includes(item.key)
  ) {
    const source = await fx.value('$movie');
    args = [item.key === 'useAudioPlaylistStatus' ? { sources: [source] } : source];
  }
  if (item.key === 'useAudioSampleListener') {
    const permission = await moduleFor('expo-audio').getRecordingPermissionsAsync();
    if (!permission.granted) throw new CaseConditionError('采样测试需要先授予录音权限。');
  }
  if (item.key === 'useScrollToTop') args = [{ current: null }];
  if (
    item.key === 'useReleasingSharedObject' ||
    item.key === 'useReleasingSharedObjectWithLifecycle'
  )
    args = [() => new (moduleFor('expo-modules-core').SharedObject)(), []];
  if (key === 'CameraView') {
    const api = moduleFor('expo-camera');
    if (!(await api.Camera.getCameraPermissionsAsync()).granted)
      throw new CaseConditionError('请先在相机权限用例授予摄像头权限。');
  }
  return { args, props };
}
