import Constants from 'expo-constants';
import * as StoreReview from 'expo-store-review';
import { Platform, Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Android（playStoreUrl）、iOS（appStoreUrl）和 HarmonyOS（appGalleryUrl / storeUrl）均返回各自配置的商店地址，未配置时返回 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  function verify() {
    const config = Constants.expoConfig;
    const harmony = (config as Record<string, unknown> | null | undefined)?.harmony as
      | Record<string, unknown>
      | undefined;
    const harmonyUrl = harmony?.appGalleryUrl ?? harmony?.storeUrl;
    const configured =
      Platform.OS === 'android'
        ? config?.android?.playStoreUrl
        : Platform.OS === 'ios'
          ? config?.ios?.appStoreUrl
          : String(Platform.OS) === 'harmony'
            ? typeof harmonyUrl === 'string'
              ? harmonyUrl
              : undefined
            : undefined;
    const url = StoreReview.storeUrl();
    assertResult(url === (configured ?? null), `商店地址与配置不一致：${url}`);
    return `platform=${Platform.OS} | configured=${configured ?? 'null'} | storeUrl()=${url ?? 'null'}`;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用当前 Demo 的应用配置（app.json / app.config.js），支持 iOS、Android 与 HarmonyOS。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取商店地址」。'}</Text>
        <Text>{'2. 核对返回地址与当前平台的应用商店配置一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取商店地址">
        <ActionButton
          label="读取商店地址"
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
