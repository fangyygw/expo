import { useState } from 'react';
import { Text } from 'react-native';
import {
  Asset,
  getPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-media-library';
import {
  findReadableAlbum,
  isCancelledByUser,
  permissionSummary,
  requireReadAccess,
  sampleUri,
  withAlbum,
} from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'getPermissionsAsync(true) 与 requestPermissionsAsync(true) 返回合法权限对象；Asset.create(uri, album) 创建 160 × 96 样例并写入目标相册，结束后清理。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();

  async function verify() {
    const logs: string[] = [];
    const writeChecked = await getPermissionsAsync(true);
    logs.push('getPermissionsAsync(true)：' + permissionSummary(writeChecked));

    const writeRequested = await requestPermissionsAsync(true);
    logs.push('requestPermissionsAsync(true)：' + permissionSummary(writeRequested));

    if (!writeRequested.granted) {
      setSteps(logs);
      throw new CaseConditionError('未授予媒体库写入权限，未执行 Asset.create(uri, album)。');
    }

    await requireReadAccess();

    const runCreateIntoAlbum = async (
      album: Awaited<ReturnType<typeof findReadableAlbum>>,
      cleanupAlbumMembership: boolean
    ) => {
      const uri = await sampleUri();
      let created: Asset | undefined;
      let hasPrimaryError = false;
      try {
        created = await Asset.create(uri, album);
        const info = await created.getInfo();
        assertResult(
          Boolean(created.id) && info.width === 160 && info.height === 96,
          `创建资产尺寸异常：${JSON.stringify(info)}`
        );
        const members = await album.getAssets();
        assertResult(
          members.some((item) => item.id === created!.id),
          '目标相册中未查到刚创建的资产'
        );
        logs.push(`Asset.create(uri, album)：id 有效，尺寸 ${info.width} × ${info.height}，已加入相册`);
        return logs.join('\n');
      } catch (error) {
        if (isCancelledByUser(error)) {
          throw new CaseConditionError('用户取消了系统保存或删除确认弹窗。');
        }
        hasPrimaryError = true;
        throw error;
      } finally {
        if (created) {
          if (cleanupAlbumMembership) {
            try {
              await album.removeAssets([created]);
            } catch {
              // Deletion below handles cleanup when removeAssets is unsupported.
            }
          }
          try {
            let stillExists = true;
            try {
              await new Asset(created.id).getInfo();
            } catch {
              stillExists = false;
            }
            if (stillExists) {
              await created.delete();
            }
            logs.push('已清理 Asset.create(uri, album) 创建的测试样例');
          } catch (cleanupError) {
            if (!hasPrimaryError) {
              if (isCancelledByUser(cleanupError)) {
                throw new CaseConditionError('用户取消了系统删除确认弹窗，测试样例可能仍保留在相册中。');
              }
              throw cleanupError;
            }
          }
        }
      }
    };

    try {
      const summary = await withAlbum((album) => runCreateIntoAlbum(album, false));
      setSteps(logs);
      return summary;
    } catch (error) {
      if (error instanceof CaseConditionError && error.message.includes('Album.create')) {
        const existingAlbum = await findReadableAlbum();
        logs.push('Album.create 不可用，改用现有用户相册验证 Asset.create(uri, album)');
        const summary = await runCreateIntoAlbum(existingAlbum, true);
        setSteps(logs);
        return summary;
      }
      setSteps(logs);
      throw error;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS。需授予媒体库读写权限；若平台不支持代码创建相册，需提前准备至少一个可见用户相册。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证 writeOnly 与指定相册创建」。'}</Text>
        <Text>{'2. 程序调用 getPermissionsAsync(true) 与 requestPermissionsAsync(true)，随后执行 Asset.create(uri, album) 并核对新资产位于目标相册中，最后自动删除样例。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'writeOnly 权限与 Asset.create(uri, album)'}>
        <ActionButton
          label={'验证 writeOnly 与指定相册创建'}
          disabled={state.phase === 'running'}
          onPress={() => {
            setSteps([]);
            void run(verify);
          }}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        {steps.map((step, index) => (
          <DataRow key={index} label={String(index + 1)} value={step} />
        ))}
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
