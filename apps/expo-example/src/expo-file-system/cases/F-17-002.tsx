import { EncodingType, File, FileMode } from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected =
  'writableStream / readableStream / stream / formData、EncodingType.Base64、全部 FileMode 枚举及关闭句柄报错均符合预期。';

export default function TestCase() {
  return (
    <FileApiCase
      title="流、formData、Base64 与 FileMode"
      actionLabel="校验流与句柄模式"
      precondition="示例应用可读写沙箱缓存目录（Paths.cache），无需额外权限。"
      steps={[
        '1. 点击「校验流与句柄模式」，使用 writableStream 写入数据，再用 readableStream 与 stream 读回字节。',
        '2. 写入 application/x-www-form-urlencoded 文本并调用 File#formData 解析字段，校验 EncodingType.Base64 往返。',
        '3. 依次校验 FileMode.WriteOnly / Append / Truncate / ReadOnly / ReadWrite，并确认关闭句柄后 readBytes 抛错。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-17-002', log, async (root) => {
          const streamFile = new File(root, 'stream.txt');
          streamFile.create();
          const writer = streamFile.writableStream().getWriter();
          await writer.write(new Uint8Array([72, 101, 108, 108, 111])); // "Hello"
          await writer.close();
          log(`writableStream 写入 5 字节，size=${streamFile.size}`);

          const readStreamBytes = async (source: ReadableStream<Uint8Array>) => {
            const reader = source.getReader();
            const out: number[] = [];
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              out.push(...Array.from(value));
            }
            return out;
          };

          const r1 = await readStreamBytes(streamFile.readableStream());
          const r2 = await readStreamBytes(streamFile.stream());
          log(`readableStream=${JSON.stringify(r1)}, stream=${JSON.stringify(r2)}`);
          check(r1.join(',') === '72,101,108,108,111', 'readableStream 数据异常');
          check(r2.join(',') === '72,101,108,108,111', 'stream 数据异常');

          const formFile = root.createFile('form.txt', 'application/x-www-form-urlencoded');
          formFile.write('greeting=expo&sdk=57');
          const form = (await formFile.formData()) as unknown as {
            get(name: string): FormDataEntryValue | null;
          };
          const greeting = form.get('greeting');
          const sdk = form.get('sdk');
          log(`formData(): greeting=${String(greeting)}, sdk=${String(sdk)}`);
          check(greeting === 'expo' && sdk === '57', 'formData() 解析结果异常');

          const b64File = new File(root, 'b64.bin');
          b64File.create();
          b64File.write('YWJj', { encoding: EncodingType.Base64 });
          const b64Text = b64File.textSync();
          log(`EncodingType.Base64 写入 'YWJj' → textSync()='${b64Text}'`);
          check(b64Text === 'abc', `Base64 写入异常: ${b64Text}`);

          const modeFile = new File(root, 'modes.txt');
          modeFile.create();
          const wo = modeFile.open(FileMode.WriteOnly);
          wo.writeBytes(new Uint8Array([97, 98])); // ab
          wo.close();
          const wa = modeFile.open(FileMode.Append);
          wa.writeBytes(new Uint8Array([99])); // abc
          wa.close();
          check(modeFile.textSync() === 'abc', `WriteOnly+Append 异常: ${modeFile.textSync()}`);

          const ro = modeFile.open(FileMode.ReadOnly);
          const read3 = ro.readBytes(3);
          ro.close();
          let closedThrew = false;
          try {
            ro.readBytes(1);
          } catch {
            closedThrew = true;
          }
          log(`ReadOnly=[${Array.from(read3).join(',')}]，close 后再读抛错=${closedThrew}`);
          check(closedThrew, '关闭后的句柄再次 readBytes 应抛错');

          const wt = modeFile.open(FileMode.Truncate);
          wt.close();
          check(modeFile.size === 0, `Truncate 后大小应为 0，实际 ${modeFile.size}`);

          const rw = modeFile.open(FileMode.ReadWrite);
          rw.writeBytes(new Uint8Array([65, 66]));
          rw.offset = 0;
          const rwBytes = rw.readBytes(2);
          rw.close();
          log(`ReadWrite 读回=[${Array.from(rwBytes).join(',')}]`);
          check(rwBytes.join(',') === '65,66', 'ReadWrite 异常');

          return 'Streams、formData、Base64 与 5 种 FileMode 断言全部通过。';
        })
      }
    />
  );
}
