import { useLocalSearchParams, useNavigation, usePathname, useRouter } from 'expo-router';
import { createContext, useContext, useState, type PropsWithChildren } from 'react';
import { ScrollView, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel } from '../ui';
import { assertResult } from '../validation/publicTypes';

export const navigationMethods = [
  'push', 'navigate', 'replace', 'back', 'dismiss', 'dismissAll',
  'dismissTo', 'canGoBack', 'canDismiss', 'setParams',
] as const;
type Method = (typeof navigationMethods)[number];
type Expected = { step: string; depth: number; marker?: string };
const LabContext = createContext<{
  expected: Expected | null;
  setExpected: (value: Expected) => void;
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
  const returnMethod = ['back', 'dismiss', 'dismissAll', 'dismissTo', 'canGoBack', 'canDismiss'].some((method) => mode === method);
  const prepare = returnMethod && step !== 'second';
  const next = step === 'base' ? 'first' : 'second';
  const target = labRoute('first', mode);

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
          assertResult(depth >= 3 && router[mode]() === true, '三层测试栈应支持返回或关闭。');
          return mode + '：true；当前栈深：' + depth;
        });
    }
  }

  function verify() {
    if (!expected) throw new CaseConditionError('请先执行本页目标方法。');
    const actualDepth = navigation.getState()?.routes.length;
    assertResult(step === expected.step && actualDepth === expected.depth &&
      (expected.marker === undefined || marker === expected.marker), '当前路由、栈深或参数与预期不同。');
    return '路径：' + location + '；栈深：' + actualDepth + (marker ? '；参数：' + marker : '');
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 18, gap: 14 }}>
      <Panel eyebrow="交互测试" title={'运行 router.' + mode}>
        <Text>当前路径 {location}</Text>
        <Text>参数 {marker ?? '无'}</Text>
        {expected ? (
          <ActionButton label="核对路径与栈" onPress={() => void run(verify)} />
        ) : prepare ? (
          <ActionButton label={'准备栈 · ' + next} onPress={() => router.push(labRoute(next, mode))} />
        ) : (
          <ActionButton label={'执行 ' + mode} onPress={execute} />
        )}
        <ActionButton label="返回路由模块" onPress={() => router.dismissTo('/module/expo-router')} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected="目标路径、参数和测试栈深度符合用例预期。" />
      </Panel>
    </ScrollView>
  );
}
