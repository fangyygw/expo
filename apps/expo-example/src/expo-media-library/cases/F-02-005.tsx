import { Text } from 'react-native';
import { addListener, type MediaLibraryAssetsChangeEvent } from 'expo-media-library';
import { waitForMediaEvent, withSample } from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '保存内置 PNG 后收到至少一次媒体库变更回调，且事件对象符合 MediaLibraryAssetsChangeEvent 结构。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    let count = 0;
    let lastEvent: MediaLibraryAssetsChangeEvent | undefined;
    const subscription = addListener((event) => {
      count++;
      lastEvent = event;
    });
    try {
      const received = await withSample(async () => {
        await waitForMediaEvent(() => count);
        return count;
      });
      assertResult(
        lastEvent !== undefined &&
          typeof lastEvent === 'object' &&
          lastEvent !== null &&
          typeof lastEvent.hasIncrementalChanges === 'boolean',
        '回调事件格式不符：' + JSON.stringify(lastEvent)
      );
      return '保存样例后收到 ' + received + ' 次回调，事件：' + JSON.stringify(lastEvent);
    } finally {
      subscription.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已授予照片读取权限。程序会保存一张内置 PNG 触发变更并在结束后自动删除清理。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「接收媒体库变更」，程序注册 addListener 后保存内置 PNG。'}</Text>
        <Text>{'2. 若系统弹出保存或删除确认框，请点击允许，并在「执行结果」核对回调次数与事件对象。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'接收媒体库变更'}>
        <ActionButton
          label={'接收媒体库变更'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
