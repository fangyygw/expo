import { File } from 'expo-file-system';

import { check, FileApiCase, formatBytes, shortUri } from '../FileCaseLayout';

const expected =
  '弹出系统文件选择器；选择文件后返回 canceled=false 与可读 File 实例（并输出名称与大小），取消时返回 canceled=true；随后进入「待人工审核」核对弹窗交互体验。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.pickFileAsync 系统文件选择"
      actionLabel="打开文件选择器"
      manual
      precondition="需在真机或含文档的模拟器上运行；点击按钮后会弹出系统文件选择界面。"
      steps={[
        '1. 点击「打开文件选择器」，在系统弹窗中选择任意一个文件或点击取消。',
        '2. 若选择文件，核对「执行步骤日志」中输出的文件名、大小与 exists=true；若取消，核对 canceled=true。',
        '3. 确认系统弹窗弹出与返回体验正常（本项需人工配合选择，Result 标记为「待人工审核」）。',
      ]}
      expected={expected}
      verify={async (log) => {
        const res = await File.pickFileAsync({ multipleFiles: false });
        log(`pickFileAsync 返回: canceled=${res.canceled}`);
        if (res.canceled) {
          check(res.result === null, '取消选择时 result 应为 null');
          return '用户取消文件选择（canceled=true, result=null）。';
        }
        const picked = res.result;
        check(picked !== null && picked.exists, '选中文件应存在且可读');
        log(`picked: name=${picked.name}, size=${formatBytes(picked.size)}, uri=${shortUri(picked.uri)}`);
        try {
          if (picked.uri.includes('/ExpoFileSystemPicker/') && picked.exists) {
            picked.delete();
            log('已清理临时拷贝文件');
          }
        } catch {
          // Ignore cleanup errors for externally managed URIs.
        }
        return `已选择文件 ${picked.name}（${formatBytes(picked.size)}）。`;
      }}
    />
  );
}
