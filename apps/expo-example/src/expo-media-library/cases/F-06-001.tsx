import { Asset as BundledAsset } from 'expo-asset';
import { Asset, getPermissionsAsync, requestPermissionsAsync } from 'expo-media-library';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { getErrorCode, requireReadAccess } from '../mediaFixtures';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const sample = require('../../../assets/image/sample.png');
const expected = '测试图片为 160 × 96，读回元数据并完成收藏往返（HarmonyOS API < 26 时提示收藏写入需 API 26+），最后删除此页创建的测试图片。';

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function isCanceled(error: unknown) {
  return (
    getErrorCode(error) === 'ERR_MEDIA_LIBRARY_CANCELED' ||
    (Platform.OS === 'ios' && /PHPhotosErrorDomain[^0-9]*3072\b/.test(String(error)))
  );
}

export default function PhotoCheck() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();
  const running = state.phase === 'running';

  async function verify() {
    let access = await getPermissionsAsync(false, ['photo']);
    // On Android, requesting again while already limited opens the system
    // "select more" dialog. Changing the selection belongs to F-02-004.
    if (!access.granted && access.status === 'undetermined' && access.canAskAgain) {
      access = await requestPermissionsAsync(false, ['photo']);
    }
    await requireReadAccess();
    const { localUri } = await BundledAsset.fromModule(sample).downloadAsync();
    assertResult(localUri, '样例资源不可读');
    const record = await Asset.create(localUri).catch((error: unknown) => {
      if (isCanceled(error)) {
        throw new CaseConditionError('系统未确认保存，未继续测试。');
      }
      throw new Error(`保存测试图片失败：${errorMessage(error)}`);
    });
    setSteps((values) => [...values, '已保存示例图片']);
    let stage = '尺寸回读';
    let failure: Error | undefined;
    let favoriteSkippedByApi = false;
    try {
      const size = await record.getShape();
      assertResult(
        size?.width === 160 && size.height === 96,
        `预期 160 × 96，实际 ${size ? `${size.width} × ${size.height}` : '未返回尺寸'}`
      );
      setSteps((values) => [...values, '尺寸回读 160 × 96']);
      stage = '元数据回读';
      const meta = await record.getExif();
      assertResult(meta !== null && typeof meta === 'object', '未取得 EXIF 元数据对象');
      setSteps((values) => [...values, '元数据字段数 ' + Object.keys(meta).length]);
      stage = '设置收藏';
      if (Platform.OS === 'android' && Number(Platform.Version) < 30) {
        favoriteSkippedByApi = true;
        setSteps((values) => [...values, '跳过收藏写入（Android 需 API 30+）']);
      } else {
        try {
          await record.setFavorite(true);
          assertResult((await record.getFavorite()) === true, '设置收藏没有生效');
          setSteps((values) => [...values, '已收藏，回读为 true']);
          stage = '取消收藏';
          await record.setFavorite(false);
          assertResult((await record.getFavorite()) === false, '取消收藏没有生效');
          setSteps((values) => [...values, '已取消收藏，回读为 false']);
        } catch (error) {
          if (getErrorCode(error) === 'ERR_MEDIA_FAVORITE_API') {
            favoriteSkippedByApi = true;
            setSteps((values) => [...values, '跳过收藏写入（HarmonyOS 需 API 26+）']);
          } else {
            throw error;
          }
        }
      }
    } catch (error) {
      failure = new Error(`${stage}失败：${errorMessage(error)}`);
    }
    try {
      await record.delete();
      setSteps((values) => [...values, '已清理本页创建的示例图片']);
    } catch (error) {
      if (isCanceled(error)) {
        throw new CaseConditionError(
          failure
            ? `${failure.message}\n用户取消了系统删除确认弹窗，测试图片可能仍保留在相册中。`
            : '用户取消了系统删除确认弹窗，测试图片可能仍保留在相册中。'
        );
      }
      const cleanup = `清理测试图片失败：${errorMessage(error)}`;
      throw new Error(failure ? `${failure.message}\n${cleanup}` : cleanup);
    }
    if (failure) throw failure;
    if (favoriteSkippedByApi) {
      if (Platform.OS === 'android' && Number(Platform.Version) < 30) {
        throw new CaseConditionError('Android 修改资产收藏状态需 Android 11+（API 30+）。');
      }
      throw new CaseConditionError(
        '尺寸(160 × 96)、EXIF 元数据读取与测试图片清理均已验证通过；但修改收藏状态需要 HarmonyOS API 26+（MediaAssetChangeRequest.setFavorite），当前设备版本不满足完整收藏写入条件。'
      );
    }
    return '尺寸、元数据、收藏及清理均通过。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text>适用于 iOS / Android / HarmonyOS。允许媒体库读写权限，仅使用下方内置 PNG。Android 收藏写入需 API 30+，HarmonyOS 收藏写入需 API 26+。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text>1. 点「创建测试图片并核对」，按系统提示授权媒体访问并确认保存这张内置 PNG。</Text>
          <Text>2. 程序自动回读尺寸和元数据，再尝试设置收藏和取消收藏。查看「执行结果」的逐步回显。</Text>
          <Text>3. 如果系统提示删除，确认删除这张新建图片，再核对清理记录。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text>• {expected}</Text>
          <Text>• 取消保存/删除或系统版本不满足收藏写入要求时显示「条件不满足」。回读或清理失败时显示具体阶段和错误。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="保存内置样例并回读">
        <Image source={sample} style={{ width: 160, height: 96 }} />
        <ActionButton
          label="创建测试图片并核对"
          disabled={running}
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

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
});
