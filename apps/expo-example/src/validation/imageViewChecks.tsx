import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { Image, type ImageProps, type ImageLoadEventData } from 'expo-image';
import { useSyncExternalStore } from 'react';
import { PixelRatio, Platform } from 'react-native';

type Observation = {
  load?: ImageLoadEventData;
  error?: string;
  events: string[];
  ref?: Image | null;
};
type Pending = { key: number; props: ImageProps; result: Observation; done: () => void };
let current: Pending | null = null;
let counter = 0;
const subscribers = new Set<() => void>();
const subscribe = (f: () => void) => {
  subscribers.add(f);
  return () => {
    subscribers.delete(f);
  };
};
const snapshot = () => current;
function render(value: Pending | null) {
  current = value;
  subscribers.forEach((fn) => fn());
}

export function ImageCheckHost() {
  const job = useSyncExternalStore(subscribe, snapshot);
  if (!job) return null;
  const { result } = job;
  return (
    <Image
      key={job.key}
      style={{ width: 120, height: 72 }}
      {...job.props}
      ref={(ref) => {
        result.ref = ref;
      }}
      onLoadStart={() => result.events.push('start')}
      onProgress={() => result.events.push('progress')}
      onLoad={(event) => {
        result.events.push('load');
        result.load = event;
      }}
      onError={(event) => {
        result.events.push('error');
        result.error = event.error;
      }}
      onDisplay={() => {
        result.events.push('display');
        if (result.events.includes('end')) job.done();
      }}
      onLoadEnd={() => {
        result.events.push('end');
        if (result.error || result.events.includes('display')) job.done();
      }}
    />
  );
}

async function observe(props: ImageProps, inspect: (result: Observation) => Promise<void> | void) {
  const result: Observation = { events: [] };
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const id = ++counter;
  try {
    await new Promise<void>((resolve, reject) => {
      timeout = setTimeout(
        () => reject(new Error('未收到图片加载结束事件 ' + result.events.join(','))),
        3500
      );
      render({ key: id, props, result, done: resolve });
    });
    await inspect(result);
  } finally {
    clearTimeout(timeout);
    if (current?.key === id) render(null);
  }
  return result.events.join(' → ');
}

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
function loaded(result: Observation) {
  const event = result.load;
  check(
    !result.error &&
      event &&
      event.source.width > 0 &&
      event.source.height > 0 &&
      result.events.includes('display'),
    result.error || '图片没有正确显示'
  );
  return event;
}

const gif = require('../../assets/image/animation.gif');
const sample = require('../../assets/image/sample.png');
async function localUri() {
  const uri = (await Asset.fromModule(sample).downloadAsync()).localUri;
  check(uri, '缺少本地图片文件');
  return uri;
}

const entries: [string, string, () => Promise<string>][] = [
  [
    'F-01-001',
    '静态资源加载',
    async () =>
      observe({ source: sample }, (result) => {
        const info = loaded(result).source;
        check(
          info.width === 160 && info.height === 96,
          '资源尺寸不符 ' + info.width + '×' + info.height
        );
      }),
  ],
  [
    'F-01-004',
    '按面积选择候选图片',
    async () => {
      const uri = await localUri();
      const icon = (await Asset.fromModule(require('../../assets/app-icon.png')).downloadAsync())
        .localUri;
      check(icon, '缺少图标');
      const scale = PixelRatio.get();
      return observe(
        {
          source: [
            { uri: icon, width: 1, height: 1 },
            { uri, width: 120 * scale, height: 72 * scale },
          ],
        },
        (result) => {
          check(loaded(result).source.url === uri, '没有选择与视图物理像素相符的源');
        }
      );
    },
  ],
  [
    'F-01-005',
    '内联 PNG',
    async () => {
      const source = 'data:image/png;base64,' + new File(await localUri()).base64Sync();
      return observe({ source }, (result) => {
        loaded(result);
      });
    },
  ],
  [
    'F-01-006',
    '沙箱 URI 与路径',
    async () => {
      const file = new File(Paths.cache, 'harmony-probe-' + Date.now() + '.png');
      try {
        new File(await localUri()).copySync(file);
        await observe({ source: file.uri }, (result) => {
          loaded(result);
        });
        if (Platform.OS === 'android') return 'file:// 沙箱 URI 校验通过（Android 跳过裸路径）';
        const path = decodeURIComponent(new URL(file.uri).pathname);
        return await observe({ source: path }, (result) => {
          loaded(result);
        });
      } finally {
        if (file.exists) file.delete();
      }
    },
  ],
  [
    'F-01-007',
    '动态和静态图片元数据',
    async () => {
      await observe({ source: sample }, (result) => {
        check(!loaded(result).source.isAnimated, '静态图误报为动图');
      });
      return observe({ source: gif, autoplay: false }, (result) => {
        check(loaded(result).source.isAnimated, '未识别 GIF 多帧');
      });
    },
  ],
  [
    'F-01-008',
    '哈希图片源',
    async () => {
      const uri = await localUri();
      const blurhash = await Image.generateBlurhashAsync(uri, [4, 3]);
      check(blurhash, '缺少 BlurHash');
      const thumbhash = await Image.generateThumbhashAsync(uri);
      for (const size of [16, 64, 16]) {
        await observe(
          { source: { blurhash, width: size, height: size, cacheKey: 'blurhash-' + size } },
          (result) => {
            const { width, height } = loaded(result).source;
            check(
              width === size && height === size,
              `BlurHash 期望 ${size}，实际 ${width} × ${height}`
            );
          }
        );
      }
      return observe({ source: { thumbhash } }, (result) => {
        loaded(result);
      });
    },
  ],
  [
    'F-05-001',
    '成功加载事件顺序',
    async () =>
      observe({ source: sample }, (result) => {
        const event = loaded(result);
        const sequence = result.events.filter((e) => e !== 'progress').join(',');
        const allowed = ['start,load,display,end'];
        if (Platform.OS === 'ios') allowed.push('start,load,end,display');
        if (Platform.OS === 'android') {
          allowed.push('start,display,load,end');
          if (event.cacheType === 'memory') allowed.push('display,start,load,end');
        }
        const start = result.events.indexOf('start');
        const load = result.events.indexOf('load');
        const progressInOrder = result.events.every(
          (e, i) => e !== 'progress' || (i > start && i < load)
        );
        check(
          allowed.includes(sequence) && progressInOrder,
          '事件顺序错误 ' + result.events.join(',')
        );
      }),
  ],
  [
    'F-05-002',
    '损坏图片的错误事件',
    async () =>
      observe({ source: 'data:image/png;base64,AAAA' }, (result) => {
        check(
          result.error &&
            !result.load &&
            result.events.filter((event) => event !== 'progress').join(',') === 'start,error,end',
          '预期错误事件 ' + result.events.join(',')
        );
      }),
  ],
  [
    'F-06-001',
    '动图实例启停',
    async () =>
      observe({ source: gif, autoplay: false }, async (result) => {
        check(loaded(result).source.isAnimated && result.ref, '未挂载动图');
        await result.ref.startAnimating();
        await new Promise((resolve) => setTimeout(resolve, 250));
        await result.ref.stopAnimating();
      }),
  ],
  [
    'F-06-003',
    '取得可用的原生视图引用',
    async () =>
      observe({ source: sample }, (result) => {
        loaded(result);
        check(result.ref?.getAnimatableRef(), '缺少可用于动画的视图引用');
      }),
  ],
];
export const imageViewChecks = entries.map(([code, name, run]) => ({
  key: 'expo-image',
  code,
  item: { name, run, expected: '核对真实视图事件与返回值，视觉细节单独目检。' },
}));
