import { sourceFor } from './receivers';
import { useRouter } from 'expo-router';
import { recordCase, recordExample, runRecord } from './records';
import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, type CaseResultState } from '../registry';
import { ActionButton, ActionRow, DataRow, Field, Note, Panel } from '../ui';
import { expectedFor, requirement, runPublic } from './apiRunner';
import { Fixtures, makeLab } from './fixtures';
import { actionNeedsReview, alternateFor, sampleFor } from './samples';
import { customProps, isVisual, MountedPreview, preparePreview, PublicAssetImages, type MountedRun } from './preview';
import { apiName, feature, type PublicItem } from './publicTypes';

type UIResult = CaseResultState & { checked?: boolean };
const format = (v: unknown) => JSON.stringify(v, null, 2);
const placeholder: Record<string, string> = {
  key: '本次专用键',
  image: '内置 PNG 资源编号',
  assetIcon: '内置 app-icon.png 资源编号',
  png: '缓存中的 PNG URI',
  video: '缓存中的视频 URI',
  movie: '本地视频源',
  file: '临时文件',
  outputFile: '临时目标文件',
  dir: '临时目录',
  child: '临时子目录',
  copy: '临时副本',
  event: '事件记录函数',
  failure: '错误回调',
  bytes: '4 字节数组',
  abc: 'abc 的 UTF-8 字节',
  today: '当前时间',
  yesterday: '24 小时前',
  aes: '临时 AES 密钥',
  sealed: '本地样本密文',
  gl: '离屏 GL 上下文',
  db: '内存数据库',
  db2: '第二个内存数据库',
  databaseBytes: '测试库快照',
  font: '内置字体',
  emitter: '测试事件源',
  task: '示例任务名',
  dbName: '测试库名',
};
function parsed(text: string, array: boolean) {
  const val = JSON.parse(text);
  if (!val || typeof val !== 'object' || Array.isArray(val) !== array)
    throw new Error(array ? '参数必须是 JSON 数组' : '属性必须是 JSON 对象');
  return val;
}
function contextText(item: PublicItem) {
  if (recordCase(item))
    return '请先授予读写权限。此操作会创建带 ExpoLab 标记的临时系统记录或图片副本，并在结束后尝试删除。仅在测试设备上执行。';
  if (item.entry === 'expo/devtools') return '使用连接 Metro 的开发包，并打开对应调试插件。';
  const req = requirement(item);
  if (req) return req;
  if (item.entry === 'expo-sensors')
    return '请使用真机。先查询传感器能力及权限，再订阅并移动设备，记录事件间隔。';
  if (item.entry === 'expo-battery')
    return '使用真机，可插拔充电器或切换省电模式，比较操作前后两次读数。';
  if (item.entry === 'expo-sqlite' || item.entry === 'expo-sqlite/kv-store')
    return '使用独立测试库。内存表 items 含 id 和 label 列，预置一行示例数据。';
  if (item.entry.startsWith('expo-file-system'))
    return '仅使用应用缓存中的临时目录。退出时删除本次创建的文件。';
  if (item.entry === 'expo-camera')
    return '使用真机并检查摄像头、麦克风授权。预览开始后再拍照，录像需将 mode 设置为 video。';
  if (item.entry === 'expo-asset')
    return '使用示例自带的 PNG。可切换样本的接口会在重新运行后加载新输入。';
  if (item.entry === 'expo-document-picker')
    return '从系统选择器选取测试文件或取消。使用 copyToCacheDirectory 时会检查缓存副本。';
  if (item.entry === 'expo-print' && item.key === 'selectPrinterAsync')
    return '此接口为 iOS 专属。鸿蒙真机可在功能用例中验证系统打印面板。';
  if (item.entry === 'expo-print' && item.key === 'printAsync')
    return '使用示例文档。观察系统打印界面后取消返回，实际出纸需连接打印机。';
  if (item.entry === 'expo-print' && item.key === 'printToFileAsync')
    return '使用示例 HTML 生成缓存 PDF，无需打印机。鸿蒙实现当前未返回页数。';
  if (item.entry === 'expo-system-ui') return '保持示例在前台，观察窗口背景色。';
  if (item.entry === 'expo-video-thumbnails')
    return '默认使用内置 video.mp4。鸿蒙真机可修改 time（毫秒）和 quality（0–1），运行后查看缩略图。';
  if (item.entry === 'expo-video')
    return '使用内置 video.mp4。等播放器就绪后操作并检查画面、状态、播放进度及资源释放。';
  if (item.entry.startsWith('expo-router'))
    return '通过模块页进入本用例，记录进入前后的路由和返回栈。导航动作可能离开本页。';
  if (item.entry.startsWith('expo-crypto')) return '默认数据均在本地生成，无需粘贴真实密钥或凭据。';
  return actionNeedsReview(item)
    ? '请使用测试设备和测试数据。此操作可能需要权限、网络、外部应用或改变设备状态。'
    : '保持应用在前台。先使用示例参数，再切换输入并比较结果。';
}
function linkedCase(item: PublicItem): [string, string, string] | undefined {
  const name = feature(item);
  if (item.entry === 'expo-camera' && /PictureRef|takePicture|Barcode/.test(item.key))
    return ['expo-camera', 'F-06-001', '照片引用与连续扫码'];
  if (item.entry === 'expo-document-picker' && item.key === 'getDocumentAsync')
    return ['expo-document-picker', 'F-01-001', '单选、多选与取消'];
  if (item.entry === 'expo-print') {
    const printCases: Record<string, [string, string]> = {
      printToFileAsync: ['F-01-001', '生成 PDF 并校验文件'],
      printAsync: ['F-02-001', '打开打印面板'],
      selectPrinterAsync: ['F-02-002', '选择打印机'],
    };
    const printCase = printCases[item.key];
    if (printCase) return ['expo-print', ...printCase];
  }
  if (item.entry === 'expo-video-thumbnails' && item.key === 'getThumbnailAsync')
    return ['expo-video-thumbnails', 'F-01-001', '本地视频取帧'];
  if (item.entry === 'expo-app-metrics' && /NetworkRequestObserver/.test(item.key))
    return ['expo-app-metrics', 'F-05-001', '网络请求观察'];
  if (item.entry === 'expo-dev-launcher')
    return ['expo-dev-launcher', 'F-02-001', '开发服务器切换'];
  if (
    item.entry === 'expo-updates' &&
    /reload|log|fetchUpdate|checkForUpdate|isEnabled|useUpdates/i.test(name)
  )
    return ['expo-updates', 'F-03-001', '更新与回滚'];
  if (item.entry === 'expo-location' && /LocationUpdates|Geofenc|BackgroundPermission/.test(name))
    return ['expo-location', 'F-06-001', '后台定位与围栏'];
  if (['expo-task-manager', 'expo-background-fetch', 'expo-background-task'].includes(item.entry))
    return ['expo-task-manager', 'F-03-001', '注册与执行任务'];
  if (item.entry === 'expo-notifications' && /Schedule|schedule/.test(name))
    return ['expo-notifications', 'F-06-001', '本地通知预约'];
  if (item.entry === 'expo-secure-store') return ['expo-secure-store', 'F-04-001', '生物认证保护'];
  if (item.entry === 'expo-file-system' && /Download/.test(item.key))
    return ['expo-file-system', 'F-02-001', '断点续传'];
  if (item.entry === 'expo-router/js-top-tabs' || item.entry === 'expo-router/unstable-split-view')
    return ['expo-router', 'F-11-001', '顶部标签与分栏导航'];
  if (item.entry === 'expo-sqlite' && /^SQLiteStatement#execute(Async|Sync)$/.test(item.key))
    return [
      'expo-sqlite',
      item.key.endsWith('Async') ? 'F-09-005' : 'F-09-006',
      '预处理语句与游标',
    ];
}
export default function PublicDetail({ item }: { item: PublicItem }) {
  const router = useRouter();
  const related = linkedCase(item);
  const origin = sourceFor(item.entry, item.key);
  const visual = isVisual(item),
    hook = item.kind === 'hook',
    mounted = visual || hook;
  const initial = recordCase(item) ? recordExample(item) : sampleFor(item),
    alternate = alternateFor(item);
  const [args, setArgs] = useState(() => format(initial));
  const [props, setProps] = useState(() => format(visual ? customProps(item) : {}));
  const [state, setState] = useState<UIResult>({ phase: 'idle' });
  const [notes, setNotes] = useState<string[]>([]);
  const [source, setSource] = useState<any>(null);
  const [batch, setBatch] = useState<MountedRun | null>(null);
  const [assetImages, setAssetImages] = useState<{
    uris: string[];
    onError: (error: Error) => void;
  }>();
  const [generation, setGeneration] = useState(0);
  const [busy, setBusy] = useState(false);
  const session = useRef<ReturnType<typeof makeLab> | null>(null);
  const alive = useRef(true);
  const version = useRef(0);
  const count = useRef(0);
  const tokenNames = [...new Set((args + props).match(/\$[a-zA-Z0-9]+/g) ?? [])];
  const canEdit = !!(item.args?.length || initial.length || item.min);
  const negative =
    ['getRandomBytes', 'getRandomBytesAsync', 'setOptions'].includes(feature(item)) &&
    ['expo-crypto', 'expo-splash-screen'].includes(item.entry);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      version.current++;
      void session.current
        ?.close()
        .catch((e) => console.warn('Expo example cleanup failed', String(e)));
    };
  }, []);
  async function stop() {
    const token = ++version.current;
    const currentSession = session.current;
    session.current = null;
    setSource(null);
    setBatch(null);
    setAssetImages(undefined);
    setBusy(false);
    try {
      await currentSession?.close();
      if (alive.current && token === version.current)
        setState({ phase: 'idle', output: '已停止。历史回调记录保留，可继续观察是否有新增事件。' });
    } catch (e) {
      if (alive.current && token === version.current)
        setState({ phase: 'error', output: String(e) });
    }
  }
  async function run(reject = false) {
    if (busy) return;
    const token = ++version.current;
    const current = () => alive.current && token === version.current;
    setBusy(true);
    setSource(null);
    setBatch(null);
    setAssetImages(undefined);
    setNotes([]);
    count.current = 0;
    setState({ phase: 'running', output: '正在准备测试数据并执行…' });
    const problem = (e: unknown) => {
      if (!current()) return;
      const code = (e as { code?: string })?.code;
      const message = e instanceof Error ? e.message : String(e);
      const unavailable =
        e instanceof CaseConditionError ||
        code === 'ERR_UNAVAILABLE' ||
        /unavailable|not available|unsupported|not supported|not implemented/i.test(message);
      setState({
        phase: 'error',
        output: [code, message].filter(Boolean).join(' · '),
        conditionUnmet: unavailable,
      });
    };
    let currentLab: ReturnType<typeof makeLab> | undefined;
    try {
      await session.current?.close();
      if (!current()) return;
      const lab = makeLab((message) => {
        if (!current()) return;
        const seq = ++count.current;
        const item =
          '#' + seq + ' ' + new Date().toLocaleTimeString() + ' ' + message.slice(0, 420);
        setNotes((previous) => [item, ...previous.slice(0, 7)]);
      });
      currentLab = lab;
      session.current = lab;
      const fx = new Fixtures(lab.ctx, item);
      const input = reject
        ? item.entry === 'expo-crypto'
          ? [-1]
          : [{ duration: -1 }]
        : parsed(args, true);
      if (mounted) {
        const prepared = await preparePreview(
          item,
          fx,
          await fx.value(input),
          await fx.value(parsed(props, false))
        );
        if (!current()) return;
        setGeneration(token);
        setState(
          item.entry === 'expo-asset' && hook
            ? { phase: 'running', output: '等待 Hook 返回资源。' }
            : { phase: 'success', output: '已请求挂载，请实际操作并核对预览。' }
        );
        setBatch({
          item,
          fx,
          ...prepared,
          onError: problem,
          onResult: (message) => {
            if (current()) setState({ phase: 'success', output: message });
          },
        });
      } else {
        const result = recordCase(item)
          ? await runRecord(item, fx, input)
          : await runPublic(item, input, fx, reject);
        if (current()) {
          const uris = result.previewUris;
          if (uris?.length) setAssetImages({ uris, onError: problem });
          setState({ phase: 'success', output: result.message, checked: !uris?.length && result.checked });
          if (item.kind === 'event' && /^(VideoPlayer|AudioPlayer|AudioPlaylist)#/.test(item.key))
            setSource(await fx.resource(item.key.split('#')[0]!));
        }
      }
    } catch (e) {
      problem(e);
      try {
        await currentLab?.close();
      } catch (cleanup) {
        problem(cleanup);
      }
    } finally {
      if (current()) setBusy(false);
    }
  }
  function reset(alt = false) {
    setArgs(format(alt && alternate ? alternate : initial));
    setProps(format(visual ? customProps(item, alt) : {}));
    setAssetImages(undefined);
    setState({ phase: 'idle', output: '参数已切换，重新执行后生效。' });
  }
  function launch() {
    if (recordCase(item)) {
      Alert.alert(
        '创建一次性测试记录',
        '仅对本次新建的记录执行操作。结束时尝试清理，部分系统可能要求再次确认。',
        [
          { text: '取消', style: 'cancel' },
          { text: '创建并测试', onPress: () => void run() },
        ]
      );
    } else void run();
  }
  const expected = expectedFor(item);
  return (
    <>
      <Panel eyebrow="用例说明" title={apiName(item)}>
        <DataRow label="包入口" value={item.entry} />
        {origin && <DataRow label="对象来源" value={origin} />}
        {related && (
          <ActionButton
            label={'操作用例 · ' + related[2]}
            onPress={() =>
              router.push({
                pathname: '/case/[id]',
                params: { module: related[0], id: related[1], title: related[2] },
              })
            }
          />
        )}
        {item.deprecated && <Note>兼容接口。请记录当前 SDK 的弃用提示或平台限制。</Note>}
        <Text style={s.spec}>
          <Text style={s.heading}>前置条件　</Text>
          {contextText(item)}
        </Text>
        <Text style={s.spec}>
          <Text style={s.heading}>测试步骤　</Text>1.{' '}
          {visual
            ? '检查属性并挂载组件，切换参数后重新挂载。'
            : hook
              ? item.entry === 'expo-asset'
                ? '挂载 Hook，观察加载结果。切换样本后重新挂载。'
                : '挂载 Hook，改变设备状态并刷新组件。'
              : '先运行默认样本，记录实际返回或错误，再更换条件重试。'}
          {'\n'}2. {item.group === 22 ? '触发一次系统事件并检查负载。' : '检查下方实际结果和事件。'}{' '}
          点击停止并核对资源释放。
        </Text>
        <Text style={s.spec}>
          <Text style={s.heading}>预期结果　</Text>
          {expected}
        </Text>
        {item.sig && (
          <Text selectable style={s.code}>
            {item.sig}
          </Text>
        )}
      </Panel>
      <Panel eyebrow="交互测试" title={mounted ? '参数与预览' : '输入和执行'}>
        {visual && item.options && (
          <ActionRow>
            {item.options.map((option) => (
              <ActionButton
                key={String(option)}
                label={String(option)}
                tone="secondary"
                onPress={() => setProps(format({ ...customProps(item), [feature(item)]: option }))}
              />
            ))}
          </ActionRow>
        )}
        {visual && (
          <Field
            label="属性 JSON"
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            value={props}
            onChangeText={setProps}
          />
        )}
        {canEdit && (
          <Field
            label={'参数数组 · ' + (item.args?.join('、') ?? '按签名顺序')}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            value={args}
            onChangeText={setArgs}
          />
        )}
        {tokenNames.map((token) => (
          <Note key={token}>
            {token} · {placeholder[token.slice(1)] ?? '运行时样本'}
          </Note>
        ))}
        {(canEdit || visual) && (
          <ActionRow>
            <ActionButton tone="secondary" label="默认参数" onPress={() => reset()} />
            {(alternate || visual) && (
              <ActionButton tone="secondary" label="切换样本" onPress={() => reset(true)} />
            )}
          </ActionRow>
        )}
        <ActionRow>
          <ActionButton
            testID="api-run"
            disabled={busy}
            label={mounted ? '挂载预览' : item.group === 22 ? '开始监听' : '运行用例'}
            onPress={launch}
          />
          {negative && (
            <ActionButton
              disabled={busy}
              label="异常输入"
              tone="secondary"
              onPress={() => void run(true)}
            />
          )}
          <ActionButton
            testID="api-stop"
            label="停止并清理"
            tone="secondary"
            onPress={() => void stop()}
          />
        </ActionRow>
      </Panel>
      {source && (
        <Panel eyebrow="触发事件" title="播放器">
          <ActionRow>
            {['play', 'pause', 'seekTo', 'volume', 'muted', 'playbackRate'].map((name) => (
              <ActionButton
                key={name}
                label={name}
                tone="secondary"
                onPress={() => {
                  try {
                    if (name === 'volume') source.volume = source.volume === 0.3 ? 0.7 : 0.3;
                    else if (name === 'muted') source.muted = !source.muted;
                    else if (name === 'playbackRate')
                      source.playbackRate = source.playbackRate === 1 ? 1.25 : 1;
                    else if (name === 'seekTo' && source.seekTo)
                      void Promise.resolve(source.seekTo(0.1)).catch((e) =>
                        setState({ phase: 'error', output: String(e) })
                      );
                    else if (name === 'seekTo') source.currentTime = 0.1;
                    else source[name]();
                  } catch (e) {
                    setState({ phase: 'error', output: String(e) });
                  }
                }}
              />
            ))}
          </ActionRow>
        </Panel>
      )}
      {batch && <MountedPreview key={generation} run={batch} />}
      {assetImages && (
        <Panel eyebrow="预览" title="资源图片">
          <PublicAssetImages uris={assetImages.uris} onError={assetImages.onError} />
        </Panel>
      )}
      {!!notes.length && (
        <Panel eyebrow="事件记录" title={'共 ' + count.current + ' 条 · 最近 8 条'}>
          {notes.map((row) => (
            <Text key={row} selectable style={s.code}>
              {row}
            </Text>
          ))}
        </Panel>
      )}
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          manual={!state.checked}
          ready={state.phase === 'success'}
          expected={expected}
        />
      </Panel>
    </>
  );
}
const s = StyleSheet.create({
  spec: { fontSize: 14, color: '#435268', lineHeight: 21 },
  heading: { fontSize: 15, color: '#22364D', fontWeight: '600' },
  code: {
    backgroundColor: '#F2F6FB',
    padding: 10,
    fontSize: 12,
    lineHeight: 18,
    borderRadius: 8,
    color: '#36536B',
  },
});
