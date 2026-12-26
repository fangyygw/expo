import { DomWebView } from '@expo/dom-webview';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel, palette } from '../../ui';

const expected =
  'iOS / Android 上验证平台特有属性挂载与消息通信 PASS；HarmonyOS 平台抛出条件不满足，明确说明以下属性为 iOS / Android 特有。';

const PLATFORM_ONLY_PROPS = [
  'iOS 特有：bounces、decelerationRate、scrollEnabled、pagingEnabled、hideKeyboardAccessoryView',
  'iOS 特有：allowsInlineMediaPlayback、allowsPictureInPictureMediaPlayback、allowsAirPlayForMediaPlayback',
  'iOS 特有：automaticallyAdjustContentInsets、automaticallyAdjustsScrollIndicatorInsets、contentInset、directionalLockEnabled、onContentProcessDidTerminate',
  'Android 特有：nestedScrollEnabled（onRenderProcessGone 在 HarmonyOS 上已映射到 onRenderExited）',
];

const PLATFORM_HTML_URI =
  'data:text/html;charset=utf-8,' +
  encodeURIComponent(
    '<!doctype html><html><body><script>window.ReactNativeWebView&&window.ReactNativeWebView.postMessage("platform-props-ok")</script>平台属性测试</body></html>'
  );

export default function TestCase() {
  const { state, run } = useCaseResult();
  const isMobileNative = Platform.OS === 'ios' || Platform.OS === 'android';
  const receivedRef = useRef(false);
  const [received, setReceived] = useState(false);

  async function verify() {
    if (!isMobileNative) {
      throw new CaseConditionError(
        `bounces / hideKeyboardAccessoryView / allowsInlineMediaPlayback / onContentProcessDidTerminate / nestedScrollEnabled 等属性为 iOS 或 Android 平台特有（@platform ios / @platform android），当前平台（${Platform.OS}）不适用。请使用通用属性 source、onMessage、injectedJavaScript、injectedJavaScriptObject、showsHorizontalScrollIndicator / showsVerticalScrollIndicator 与 DomWebViewRef 方法。`
      );
    }
    const deadline = Date.now() + 3000;
    while (!receivedRef.current && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (!receivedRef.current) {
      throw new Error('DomWebView 挂载后未在 3 秒内收到 platform-props-ok 消息。');
    }
    return `当前平台（${Platform.OS}）已挂载平台专属属性并成功接收消息 platform-props-ok。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在 iOS / Android / HarmonyOS 设备上运行示例应用。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「检查平台限定属性」。'}</Text>
          <Text style={styles.text}>
            {'2. iOS / Android 上核对挂载与消息回传 PASS；HarmonyOS 上确认显示「条件不满足」及清晰说明，无崩溃。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'iOS / Android 特有属性清单'}>
        <Note>{PLATFORM_ONLY_PROPS.join('\n')}</Note>
        {isMobileNative ? (
          <View style={styles.probe}>
            <DomWebView
              source={{ uri: PLATFORM_HTML_URI }}
              bounces={false}
              scrollEnabled={false}
              hideKeyboardAccessoryView={true}
              allowsInlineMediaPlayback={true}
              nestedScrollEnabled={true}
              onMessage={(event) => {
                if (event.nativeEvent.data === 'platform-props-ok') {
                  receivedRef.current = true;
                  setReceived(true);
                }
              }}
              style={styles.webview}
            />
            <Text style={styles.probeHint}>
              {received ? '已收到：platform-props-ok' : '等待 WebView 消息…'}
            </Text>
          </View>
        ) : null}
        <ActionButton
          label={'检查平台限定属性'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  probe: { gap: 6 },
  webview: { height: 56, width: '100%' },
  probeHint: { color: palette.muted, fontSize: 12 },
});
