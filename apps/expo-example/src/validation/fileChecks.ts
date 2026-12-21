import { Directory, File, FileMode, Paths } from 'expo-file-system';
import * as legacy from 'expo-file-system/legacy';
import { Platform } from 'react-native';

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
async function mustReject(operation: () => unknown, label: string) {
  try {
    await operation();
  } catch {
    return;
  }
  throw new Error(label + ' 应拒绝操作');
}

export async function verifyDirectoryCopy() {
  const work = new Directory(Paths.cache, 'copy-' + Date.now());
  work.create();
  try {
    const source = work.createDirectory('原始 文档');
    const sub = source.createDirectory('子目录');
    sub.createDirectory('empty');
    const file = sub.createFile('文本.txt', 'text/plain');
    file.write('鸿蒙🙂');
    const first = new Directory(work, 'clone');
    source.copySync(first);
    const target = work.createDirectory('dest');
    await source.copy(target);
    const second = new Directory(target, source.name);
    file.write('changed');
    for (const copy of [first, second]) {
      check(new Directory(copy, '子目录', 'empty').exists, '空子目录丢失');
      check(new File(copy, '子目录', '文本.txt').textSync() === '鸿蒙🙂', '副本没有独立保存');
    }
    second.createFile('stale.txt', 'text/plain');
    await mustReject(() => source.copy(target), '未允许覆盖');
    check(new File(second, 'stale.txt').exists, '拒绝覆盖后原文件丢失');
    await source.copy(target, { overwrite: true });
    check(
      !new File(second, 'stale.txt').exists &&
        new File(second, '子目录', '文本.txt').textSync() === 'changed',
      '目录替换不完整'
    );
    await legacy.copyAsync({ from: source.uri, to: new Directory(work, 'legacy').uri });
    check(
      new File(work, 'legacy', '子目录', '文本.txt').textSync() === 'changed',
      'legacy 复制失败'
    );
    return '同步、异步及 legacy 目录复制通过，覆盖后无残留。';
  } finally {
    work.delete();
  }
}

export async function verifyCopyBoundaries() {
  const work = new Directory(Paths.cache, 'copy-guards-' + Date.now());
  work.create();
  try {
    const source = work.createDirectory('original');
    const file = source.createFile('keep.txt', 'text/plain');
    file.write('keep');
    await mustReject(() => source.copySync(work), '未允许覆盖已存在目标');
    await mustReject(() => new File(work, 'ghost.txt').copySync(source), '复制不存在的源文件');
    await mustReject(() => source.copy(new File(work, 'bad')), '目录复制到文件');
    await mustReject(() => file.copy(new Directory(work, 'missing')), '文件复制到不存在的目录');
    await mustReject(() => source.copySync(new Directory(work, 'missing', 'dir')), '缺少父目录');
    if (String(Platform.OS) === 'harmony') {
      await mustReject(() => source.copySync(work, { overwrite: true }), '覆盖自身');
      await mustReject(() => source.copy(new Directory(source, 'sub')), '复制到子目录');
    }
    check(
      file.textSync() === 'keep' && work.list().length === 1 && source.list().length === 1,
      '失败后源文件受损或临时目录残留'
    );
    return String(Platform.OS) === 'harmony'
      ? '7 种无效目标（含覆盖自身与子树）均已拒绝，原文件未改动。'
      : '5 种无效目标均已拒绝，原文件未改动。';
  } finally {
    work.delete();
  }
}

export async function verifyBundleAssets() {
  const root = Paths.bundle;
  check(
    root.exists &&
      (Platform.OS === 'ios' ? root.uri.startsWith('file://') : root.uri.startsWith('asset://')),
    '资源根目录缺失'
  );
  const queue = [root];
  let fixture: File | undefined;
  while (queue.length && !fixture) {
    for (const entry of queue.shift()!.list()) {
      if (entry instanceof Directory) queue.push(entry);
      else if (entry.name.endsWith('.png') && entry.size > 8 && entry.size < 65536) {
        fixture = entry;
        break;
      }
    }
  }
  check(fixture, '没有找到可读的内置 PNG');
  const png = fixture;
  check(png.bytesSync().slice(0, 8).join(',') === '137,80,78,71,13,10,26,10', '资源 PNG 文件头错误');
  const out = new File(Paths.cache, 'bundle-' + Date.now() + '.png');
  try {
    await png.copy(out);
    check(out.size === png.size && !!png.md5 && out.md5 === png.md5, '复制后的大小或摘要错误');
    const handle = out.open(FileMode.ReadOnly);
    try {
      check(
        handle.readBytes(8).join(',') === '137,80,78,71,13,10,26,10',
        '副本句柄读取文件头错误'
      );
    } finally {
      handle.close();
    }
    check(
      (
        await legacy.readAsStringAsync(png.uri, { encoding: legacy.EncodingType.Base64 })
      ).replace(/\s+/g, '') === out.base64Sync(),
      'legacy 资源读取错误'
    );
    await mustReject(() => png.write('bad'), '修改只读资源');
    await mustReject(
      () =>
        Platform.OS === 'ios'
          ? new Directory(root, 'readonly-probe-' + Date.now()).create()
          : root.createDirectory('bad'),
      '向资源目录写入'
    );
    check(!new File(root, 'nonexistent-test-file').exists, '不存在的资源被判为存在');
    return '内置 PNG 读取、复制、摘要及只读约束通过。';
  } finally {
    if (out.exists) out.delete();
  }
}
