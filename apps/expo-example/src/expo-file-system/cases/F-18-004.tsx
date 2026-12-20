import { Directory } from 'expo-file-system';

import { CaseConditionError } from '../../registry';
import { FileApiCase, shortUri } from '../FileCaseLayout';

const expected =
  '支持目录选择的设备弹出系统文件夹选择器并返回 Directory 实例；HarmonyOS 手机/平板（缺失 FolderSelection SysCap）返回 ERR_UNAVAILABLE 并进入「条件不满足」。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.pickDirectoryAsync 目录选择"
      actionLabel="打开目录选择器"
      manual
      precondition="HarmonyOS PC/2in1、Android 或 iOS 可弹出系统目录选择器；HarmonyOS 手机/平板缺少 FolderSelection 系统能力。"
      steps={[
        '1. 点击「打开目录选择器」。',
        '2. 若为 HarmonyOS 手机/平板，核对 Result 进入「条件不满足」并提示缺少 SystemCapability.FileManagement.UserFileService.FolderSelection。',
        '3. 若为支持设备，选择目录或取消后查看「执行步骤日志」与 Result。',
      ]}
      expected={expected}
      verify={async (log) => {
        try {
          const dir = await Directory.pickDirectoryAsync();
          log(`已选择目录: name=${dir.name}, uri=${shortUri(dir.uri)}, exists=${dir.exists}`);
          return `已选择目录 ${dir.name}（${shortUri(dir.uri)}）。`;
        } catch (error) {
          const code = (error as { code?: string } | null)?.code;
          const message = error instanceof Error ? error.message : String(error);
          log(`捕获异常: code=${code ?? '(无)'}, message=${message}`);
          if (code === 'ERR_UNAVAILABLE' || message.includes('FolderSelection')) {
            throw new CaseConditionError(
              '当前 HarmonyOS 设备不支持目录选择器（缺少 SystemCapability.FileManagement.UserFileService.FolderSelection，仅 PC/2in1 支持）。请改用 File.pickFileAsync。'
            );
          }
          if (code === 'ERR_DIRECTORY_PICKER_CANCELLED' || /cancel/i.test(message)) {
            return '用户取消目录选择。';
          }
          throw error;
        }
      }}
    />
  );
}
