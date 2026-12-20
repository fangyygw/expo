import { useLocalSearchParams, useNavigation, usePathname, useRouter } from 'expo-router';
import { createContext, useContext, useState, type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, DataRow, Panel, palette } from '../ui';
import { assertResult } from '../validation/publicTypes';

export const navigationMethods = [
  'push', 'navigate', 'replace', 'back', 'dismiss', 'dismissAll',
  'dismissTo', 'canGoBack', 'canDismiss', 'setParams',
] as const;
type Method = (typeof navigationMethods)[number];
type Expected = { step: string; depth: number; marker?: string };

const METHOD_GUIDE: Record<Method, { expected: string; steps: string[] }> = {
  push: {
    expected: '页面跳转到 /router-lab/first，导航栈深度加 1。',
    steps: [
      '1. 确认当前页为 /router-lab/base，点击「执行 push」。',
      '2. 页面跳转到 /router-lab/first 后，点击「核对路径与栈」。',
      '3. 确认 Result 显示 PASS，点击「返回路由模块」结束测试。',
    ],
  },
  navigate: {
    expected: '导航到未在栈中的 /router-lab/first，导航栈深度加 1。',
    steps: [
      '1. 确认当前页为 /router-lab/base，点击「执行 navigate」。',
      '2. 页面跳转到 /router-lab/first 后，点击「核对路径与栈」。',
      '3. 确认 Result 显示 PASS，点击「返回路由模块」结束测试。',
    ],
  },
  replace: {
    expected: '当前页由 /router-lab/base 替换为 /router-lab/first，导航栈深度保持不变。',
    steps: [
      '1. 确认当前页为 /router-lab/base，点击「执行 replace」。',
      '2. 页面替换为 /router-lab/first 后，点击「核对路径与栈」。',
      '3. 确认 Result 显示 PASS，点击「返回路由模块」结束测试。',
    ],
  },
  back: {
    expected: '在三层栈顶调用 router.back() 后返回 /router-lab/first，栈深减 1。',
    steps: [
      '1. 依次点击「准备栈 · first」与「准备栈 · second」，构建 3 层测试栈。',
      '2. 在 second 页面点击「执行 back」。',
      '3. 自动回到 first 后点击「核对路径与栈」，确认 Result 显示 PASS。',
    ],
  },
  dismiss: {
    expected: '在三层栈顶调用 router.dismiss(2) 关闭两层，返回 /router-lab/base。',
    steps: [
      '1. 依次点击「准备栈 · first」与「准备栈 · second」，构建 3 层测试栈。',
      '2. 在 second 页面点击「执行 dismiss」。',
      '3. 自动回到 base 后点击「核对路径与栈」，确认 Result 显示 PASS。',
    ],
  },
  dismissAll: {
    expected: '在三层栈顶调用 router.dismissAll() 关闭到栈首 /router-lab/base，栈深为 1。',
    steps: [
      '1. 依次点击「准备栈 · first」与「准备栈 · second」，构建 3 层测试栈。',
      '2. 在 second 页面点击「执行 dismissAll」。',
      '3. 自动回到 base 后点击「核对路径与栈」，确认 Result 显示 PASS。',
    ],
  },
  dismissTo: {
    expected: '在三层栈顶调用 router.dismissTo("/router-lab/first") 关闭到 first，栈深减 1。',
    steps: [
      '1. 依次点击「准备栈 · first」与「准备栈 · second」，构建 3 层测试栈。',
      '2. 在 second 页面点击「执行 dismissTo」。',
      '3. 自动回到 first 后点击「核对路径与栈」，确认 Result 显示 PASS。',
    ],
  },
  canGoBack: {
    expected: '三层测试栈顶栈深 >= 3 且 router.canGoBack() 返回 true。',
    steps: [
      '1. 依次点击「准备栈 · first」与「准备栈 · second」，构建 3 层测试栈。',
      '2. 在 second 页面点击「执行 canGoBack」。',
      '3. 直接查看下方 Result 自动判定为 PASS。',
    ],
  },
  canDismiss: {
    expected: '三层测试栈顶栈深 >= 3 且 router.canDismiss() 返回 true。',
    steps: [
      '1. 依次点击「准备栈 · first」与「准备栈 · second」，构建 3 层测试栈。',
      '2. 在 second 页面点击「执行 canDismiss」。',
      '3. 直接查看下方 Result 自动判定为 PASS。',
    ],
  },
  setParams: {
    expected: '保持当前路径与栈深不变，查询参数 marker 更新为「中文 a+b」。',
    steps: [
      '1. 在 /router-lab/base 点击「执行 setParams」。',
      '2. 确认页面未跳转且参数行更新为「中文 a+b」，点击「核对路径与栈」。',
      '3. 确认 Result 显示 PASS，点击「返回路由模块」结束测试。',
    ],
  },
};

const LabContext = createContext<{
  expected: Expected | null;
  setExpected: (value: Expected | null) => void;
} | null>(null);

export function RouterLabProvider({ children }: PropsWithChildren) {
  const [expected, setExpected] = useState<Expected | null>(null);
  return <LabContext.Provider value={{ expected, setExpected }}>{children}</LabContext.Provider>;
}

export function labRoute(step: string, mode: string) {
  return { pathname: '/router-lab/[step]' as const, params: { step, mode } };
}

export function RouterLabScreen() {
  const context = useContext(LabContext);
  if (!context) throw new Error('路由测试必须在 RouterLabProvider 下运行。');
  const { expected, setExpected } = context;
  const { step, mode = 'navigate', marker } = useLocalSearchParams<{ step: string; mode?: Method; marker?: string }>();
  const location = usePathname();
  const router = useRouter();
  const navigation = useNavigation();
  const { state, run } = useCaseResult();
  const currentDepth = navigation.getState()?.routes.length ?? 0;
  const returnMethod = ['back', 'dismiss', 'dismissAll', 'dismissTo', 'canGoBack', 'canDismiss'].some((method) => mode === method);
  const prepare = returnMethod && step !== 'second';
  const next = step === 'base' ? 'first' : 'second';
  const target = labRoute('first', mode);
  const guide = METHOD_GUIDE[mode] ?? METHOD_GUIDE.navigate;

  function execute() {
    const depth = navigation.getState()?.routes.length;
    if (prepare || depth === undefined) return;
    switch (mode) {
      case 'push':
        setExpected({ step: 'first', depth: depth + 1 });
        router.push(target);
        return;
      case 'navigate':
        setExpected({ step: 'first', depth: depth + 1 });
        router.navigate(target);
        return;
      case 'replace':
        setExpected({ step: 'first', depth });
        router.replace(target);
        return;
      case 'back':
        setExpected({ step: 'first', depth: depth - 1 });
        router.back();
        return;
      case 'dismiss':
        setExpected({ step: 'base', depth: depth - 2 });
        router.dismiss(2);
        return;
      case 'dismissAll':
        setExpected({ step: 'base', depth: 1 });
        router.dismissAll();
        return;
      case 'dismissTo':
        setExpected({ step: 'first', depth: depth - 1 });
        router.dismissTo(target);
        return;
      case 'setParams':
        setExpected({ step, depth, marker: '中文 a+b' });
        router.setParams({ marker: '中文 a+b' });
        return;
      case 'canGoBack':
      case 'canDismiss':
        void run(() => {
          const result = router[mode]();
          assertResult(depth >= 3 && result === true, `期望三层栈顶 ${mode}() 返回 true，实际栈深=${depth}，返回值=${String(result)}。`);
          return [
            `[1] 当前路径：${location}`,
            `[2] 当前测试栈深度：${depth}（>= 3）`,
            `[3] router.${mode}() = ${String(result)}`,
          ].join('\n');
        });
    }
  }

  function verify() {
    if (!expected) throw new CaseConditionError('请先执行本页目标方法。');
    const actualDepth = navigation.getState()?.routes.length;
    assertResult(
      step === expected.step &&
        actualDepth === expected.depth &&
        (expected.marker === undefined || marker === expected.marker),
      `实际状态与预期不符：step=${step}（期望 ${expected.step}），栈深=${String(actualDepth)}（期望 ${expected.depth}），marker=${String(marker ?? '无')}（期望 ${String(expected.marker ?? '无')}）。`
    );
    const summary = [
      `[1] 执行方法：router.${mode}`,
      `[2] 目标路径：${location}（step=${step}）`,
      `[3] 实测栈深：${actualDepth}（预期 ${expected.depth}）`,
      ...(expected.marker !== undefined ? [`[4] 实测参数 marker：${String(marker)}`] : []),
    ].join('\n');
    setExpected(null);
    return summary;
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Panel eyebrow="用例说明">
        <View style={styles.section}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.body}>已从 expo-router 模块用例页进入独立测试栈 /router-lab/[step]。</Text>
        </View>
        <View style={styles.section}>
          <Text style={styles.heading}>测试步骤</Text>
          {guide.steps.map((line, idx) => (
            <Text key={idx} style={styles.body}>{line}</Text>
          ))}
        </View>
        <View style={styles.section}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.body}>{guide.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'运行 router.' + mode}>
        <DataRow label="当前路径" value={location} />
        <DataRow label="当前栈深" value={String(currentDepth)} />
        <DataRow label="查询参数 marker" value={marker ?? '无'} />
        {expected ? (
          <ActionButton label="核对路径与栈" onPress={() => void run(verify)} />
        ) : prepare ? (
          <ActionButton label={'准备栈 · ' + next} onPress={() => router.push(labRoute(next, mode))} />
        ) : (
          <ActionButton label={'执行 ' + mode} onPress={execute} />
        )}
        <ActionButton
          label="返回路由模块"
          onPress={() => {
            setExpected(null);
            router.dismissTo('/module/expo-router');
          }}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={guide.expected} />
      </Panel>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    padding: 18,
    gap: 14,
  },
  section: {
    gap: 4,
  },
  heading: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  body: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
  },
});
