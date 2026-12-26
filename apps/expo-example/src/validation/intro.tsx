import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Platform, Pressable, Text, View } from 'react-native';
import { ActionButton, ActionRow, Note, Panel } from '../ui';
import { CaseResult, useCaseResult } from '../registry';
import { assertResult } from './publicTypes';

const intro: Record<string, [string, string]> = {
  'expo-standard-web-crypto': [
    '随机数组的原地写入',
    '分别填充 8 位和 16 位数组，返回值应保持同一引用。',
  ],
  'expo-apple-authentication': [
    '平台能力检测',
    'iOS 返回 true，Android/HarmonyOS 返回 false，不会发起登录。',
  ],
  'expo-dev-client': ['菜单唤起和关闭', '先打开开发菜单，关闭后点击隐藏或关闭，确认页面状态保留。'],
  'expo-processing': ['实时画布', '启动绘图后观察背景色变化。停止后画布应卸载。'],
  'expo-html-elements': ['语义文本排版', '切换标题和段落内容，核对加粗、斜体、列表及更新。'],
};
export function IntroList({ moduleId }: { moduleId: string }) {
  const router = useRouter();
  const [title, desc] = intro[moduleId]!;
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: '#636E7D', fontSize: 18 }}>F-01 基础功能（1）</Text>
      <Pressable
        style={{ padding: 12, borderRadius: 8, backgroundColor: 'white', gap: 5 }}
        onPress={() =>
          router.navigate({
            pathname: '/case/[id]',
            params: { id: 'F-01-001', title, module: moduleId },
          })
        }>
        <Text style={{ color: '#333', fontSize: 15 }}>F-01-001 {title}</Text>
        <Text style={{ color: '#666' }}>{desc}</Text>
      </Pressable>
    </View>
  );
}
export function Intro({ moduleId: id }: { moduleId: string }) {
  const [title, expected] = intro[id]!;
  const { run, state } = useCaseResult();
  const [live, setLive] = useState(false);
  const [large, setLarge] = useState(false);
  const visual = id === 'expo-processing' || id === 'expo-html-elements';
  const manual = visual || id === 'expo-dev-client';
  return (
    <>
      <Panel eyebrow="用例说明" title={title}>
        <Note>前置条件</Note>
        <Text>使用当前已安装的示例应用，保持应用在前台运行。</Text>
        <Note>测试步骤与预期结果</Note>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="操作与预览">
        {visual ? (
          <>
            <ActionButton label={live ? '卸载组件' : '启动预览'} onPress={() => setLive(!live)} />
            {live && id === 'expo-processing' && <Sketch />}
            {live && id === 'expo-html-elements' && (
              <>
                <ActionButton label="切换文本" onPress={() => setLarge(!large)} />
                <Semantic large={large} />
              </>
            )}
          </>
        ) : id === 'expo-dev-client' ? (
          <ActionRow>
            {['openMenu', 'hideMenu', 'closeMenu'].map((name) => (
              <ActionButton
                key={name}
                label={name}
                onPress={() =>
                  void run(() => {
                    require('expo-dev-client')[name]();
                    return name + ' 已调用';
                  })
                }
              />
            ))}
          </ActionRow>
        ) : (
          <ActionButton
            label="运行用例"
            disabled={state.phase === 'running'}
            onPress={() =>
              void run(async () => {
                if (id === 'expo-standard-web-crypto') {
                  const api = require('expo-standard-web-crypto').default;
                  for (const buffer of [new Uint8Array(32), new Uint16Array(16)]) {
                    assertResult(api.getRandomValues(buffer) === buffer, '没有返回原数组');
                    assertResult(
                      buffer.some((v: number) => v !== 0),
                      '数组未改变'
                    );
                  }
                  return '两种类型均原地写入';
                }
                const ready = await require('expo-apple-authentication').isAvailableAsync();
                const expectedAvailable = Platform.OS === 'ios';
                assertResult(
                  ready === expectedAvailable,
                  `平台 ${Platform.OS} 的 Apple 登录能力应为 ${expectedAvailable}，实际为 ${ready}`
                );
                return `platform=${Platform.OS} | isAvailableAsync() = ${ready}`;
              })
            }
          />
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          manual={manual}
          ready={live || state.phase === 'success'}
          expected={expected}
        />
      </Panel>
    </>
  );
}
function Sketch() {
  const { ProcessingView } = require('expo-processing');
  return (
    <ProcessingView
      style={{ height: 190 }}
      sketch={(p: any) => {
        p.draw = () => p.background(p.frameCount % 255, 90, 150);
      }}
    />
  );
}
function Semantic({ large }: { large: boolean }) {
  const { H1, P, Strong, EM, UL, LI } = require('@expo/html-elements');
  return (
    <View>
      <H1>{large ? 'HarmonyOS SDK 57' : '你好'}</H1>
      <P>
        <Strong>粗体</Strong>
        <EM>斜体</EM>
      </P>
      <UL>
        <LI>第一项</LI>
        <LI>{large ? '第二项已更新' : '第二项'}</LI>
      </UL>
    </View>
  );
}
