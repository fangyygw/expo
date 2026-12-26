import {
  ObserveErrorBoundary,
  ObserveInteractiveMarker,
  ObserveRoot,
  useObserve,
} from 'expo-observe';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'ObserveRoot.wrap 生成带显示名的包装组件，ObserveInteractiveMarker 与 useObserve 正常触发打点，ObserveErrorBoundary 捕获子树异常并在 resetError 后恢复渲染。';

function ObserveHookProbe({ onMarked }: { onMarked: () => void }) {
  const { markInteractive } = useObserve();
  const called = useRef(false);
  useEffect(() => {
    if (called.current) return;
    called.current = true;
    markInteractive({ params: { via: 'hook' } });
    onMarked();
  }, [markInteractive, onMarked]);
  return <Text>{'useObserve 子节点已挂载'}</Text>;
}

function FlakyChild({
  shouldThrowRef,
  onRecovered,
}: {
  shouldThrowRef: { current: boolean };
  onRecovered: () => void;
}) {
  if (shouldThrowRef.current) {
    throw new Error('ObserveErrorBoundary 测试异常');
  }
  useEffect(() => {
    onRecovered();
  }, [onRecovered]);
  return <Text>{'受保护子节点已正常渲染'}</Text>;
}

function BoundaryFallback({
  error,
  resetError,
  onCaught,
}: {
  error: unknown;
  resetError: () => void;
  onCaught: (msg: string, reset: () => void) => void;
}) {
  const message = error instanceof Error ? error.message : String(error);
  useEffect(() => {
    onCaught(message, resetError);
  }, [message, resetError, onCaught]);
  return <Text>{`已捕获错误：${message}`}</Text>;
}

function BaseSample() {
  return null;
}
const WrappedSample = ObserveRoot.wrap(BaseSample);

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [active, setActive] = useState(false);
  const shouldThrowRef = useRef(true);
  const statusRef = useRef({
    hookMarked: false,
    caughtMessage: '',
    recovered: false,
    resetFn: null as null | (() => void),
  });

  async function verify() {
    shouldThrowRef.current = true;
    statusRef.current = {
      hookMarked: false,
      caughtMessage: '',
      recovered: false,
      resetFn: null,
    };
    const wrappedName = WrappedSample.displayName || '';
    assertResult(
      wrappedName.includes('ObserveRoot'),
      `ObserveRoot.wrap displayName 异常：${wrappedName}`
    );
    setActive(true);
    try {
      const catchDeadline = Date.now() + 2500;
      while (
        (!statusRef.current.caughtMessage || !statusRef.current.hookMarked) &&
        Date.now() < catchDeadline
      ) {
        await new Promise((r) => setTimeout(r, 80));
      }
      assertResult(statusRef.current.hookMarked, 'useObserve().markInteractive 未触发');
      assertResult(
        statusRef.current.caughtMessage.includes('ObserveErrorBoundary 测试异常'),
        `ObserveErrorBoundary 未捕获预期异常：${statusRef.current.caughtMessage}`
      );
      assertResult(typeof statusRef.current.resetFn === 'function', 'fallback 缺少 resetError');

      shouldThrowRef.current = false;
      statusRef.current.resetFn?.();

      const recoverDeadline = Date.now() + 2500;
      while (!statusRef.current.recovered && Date.now() < recoverDeadline) {
        await new Promise((r) => setTimeout(r, 80));
      }
      assertResult(statusRef.current.recovered, '调用 resetError 后子节点未能恢复渲染');

      return [
        `ObserveRoot.wrap.displayName = ${wrappedName}`,
        'ObserveInteractiveMarker & useObserve 挂载打点: true',
        `ObserveErrorBoundary 捕获异常: ${statusRef.current.caughtMessage}`,
        'resetError() 后恢复渲染: true',
      ].join('\n');
    } finally {
      shouldThrowRef.current = false;
      setActive(false);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS）。测试异常被局部 ErrorBoundary 捕获，不会导致页面崩溃。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证组件封装与错误边界」。'}</Text>
        <Text>{'2. 程序依次验证 ObserveRoot.wrap、ObserveInteractiveMarker、useObserve、异常捕获与 resetError 恢复。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="ObserveRoot、错误边界、交互标记组件与 useObserve">
        <ActionButton
          label="验证组件封装与错误边界"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {active && (
          <View style={{ marginTop: 8, gap: 4 }}>
            <ObserveRoot errorBoundaryFallback={null}>
              <ObserveInteractiveMarker params={{ caseId: 'F-02-001' }} />
              <ObserveHookProbe
                onMarked={() => {
                  statusRef.current.hookMarked = true;
                }}
              />
              <ObserveErrorBoundary
                fallback={({ error, resetError }) => (
                  <BoundaryFallback
                    error={error}
                    resetError={resetError}
                    onCaught={(msg, reset) => {
                      statusRef.current.caughtMessage = msg;
                      statusRef.current.resetFn = reset;
                    }}
                  />
                )}>
                <FlakyChild
                  shouldThrowRef={shouldThrowRef}
                  onRecovered={() => {
                    statusRef.current.recovered = true;
                  }}
                />
              </ObserveErrorBoundary>
            </ObserveRoot>
          </View>
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
