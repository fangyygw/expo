import { Asset as BundledAsset } from 'expo-asset';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const sample = require('../../../assets/image/sample.png');
const expected = '测试图片为 160 × 96，读回元数据并完成收藏往返，最后删除此页创建的测试图片。';
const isHarmony = String(Platform.OS) === 'harmony';

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default function PhotoCheck() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();
  const running = state.phase === 'running';

  async function verify() {
    if (!isHarmony && !(await requestPermissionsAsync()).granted) {
      throw new CaseConditionError('未授予媒体库权限，未创建测试图片。');
    }
    const { localUri } = await BundledAsset.fromModule(sample).downloadAsync();
    assertResult(localUri, '样例资源不可读');
    const record = await Asset.create(localUri).catch((error: unknown) => {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ERR_MEDIA_LIBRARY_CANCELED') {
        throw new CaseConditionError('系统未确认保存，未继续测试。');
      }
      throw new Error(`保存测试图片失败：${errorMessage(error)}`);
    });
    setSteps((values) => [...values, '已保存示例图片']);
    let stage = '尺寸回读';
    let failure: Error | undefined;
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
      await record.setFavorite(true);
      assertResult((await record.getFavorite()) === true, '设置收藏没有生效');
      setSteps((values) => [...values, '已收藏，回读为 true']);
      stage = '取消收藏';
      await record.setFavorite(false);
      assertResult((await record.getFavorite()) === false, '取消收藏没有生效');
      setSteps((values) => [...values, '已取消收藏，回读为 false']);
    } catch (error) {
      failure = new Error(`${stage}失败：${errorMessage(error)}`);
    }
    try {
      await record.delete();
      setSteps((values) => [...values, '已清理本页创建的示例图片']);
    } catch (error) {
      const cleanup = `清理测试图片失败：${errorMessage(error)}`;
      throw new Error(failure ? `${failure.message}\n${cleanup}` : cleanup);
    }
    if (failure) throw failure;
    return '尺寸、元数据、收藏及清理均通过。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text>仅使用下方内置 PNG。鸿蒙真机的收藏写入需要 API 26。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text>
            {isHarmony
              ? '1. 点「创建测试图片并核对」，在系统弹窗确认保存这张 PNG。'
              : '1. 点「创建测试图片并核对」，按系统提示授权媒体访问并保存。'}
          </Text>
          <Text>2. 程序自动回读尺寸和元数据，再设置收藏和取消收藏。查看「执行结果」的逐步回显。</Text>
          <Text>3. 如果系统提示删除，确认删除这张新建图片，再核对清理记录。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text>• {expected}</Text>
          <Text>• 取消保存时显示「条件不满足」。回读、收藏或清理失败时显示具体阶段和错误。</Text>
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
