import * as Clipboard from 'expo-clipboard';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

export const textSample = 'Expo Demo 剪贴板文本';
export const htmlSample = '<p>Expo Demo <b>HTML</b></p>';
export const urlSample = 'https://example.com/';

export async function sampleImage() {
  const asset = await Asset.fromModule(require('../../assets/image/sample.png')).downloadAsync();
  if (!asset.localUri) throw new Error('未取得内置图片 URI。');
  return await new File(asset.localUri).base64();
}

async function writeAndAwaitText(
  subscribe: (listener: (event: Clipboard.ClipboardEvent) => void) => Clipboard.Subscription,
  value: string
) {
  let subscription: Clipboard.Subscription | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const change = new Promise<Clipboard.ContentType[]>((resolve, reject) => {
      subscription = subscribe(({ contentTypes }) => {
        if (contentTypes.includes(Clipboard.ContentType.PLAIN_TEXT)) resolve(contentTypes);
      });
      timer = setTimeout(() => reject(new Error('等待剪贴板事件超时。')), 3500);
    });
    const [written, types] = await Promise.all([Clipboard.setStringAsync(value), change]);
    if (!written) throw new Error('测试文本写入失败。');
    return types;
  } finally {
    clearTimeout(timer);
    subscription?.remove();
  }
}

export async function proveClipboardEvent() {
  return await writeAndAwaitText(Clipboard.addClipboardListener, textSample + ' · ' + Date.now());
}

export async function proveClipboardRemoval(
  remove: (subscription: Clipboard.Subscription) => void
) {
  let calls = 0;
  const subscription = Clipboard.addClipboardListener(({ contentTypes }) => {
    if (contentTypes.includes(Clipboard.ContentType.PLAIN_TEXT)) calls++;
  });
  let removed = false;
  try {
    await proveClipboardEvent();
    if (!calls) throw new Error('没有观测到退订前事件。');
    remove(subscription);
    removed = true;
    const baseline = calls;
    await writeAndAwaitText(Clipboard.addClipboardListener, textSample + ' · 退订后 ' + Date.now());
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (calls !== baseline) throw new Error('退订后仍收到回调。');
    return '旧订阅无回调，对照订阅收到事件。';
  } finally {
    if (!removed) subscription.remove();
  }
}
