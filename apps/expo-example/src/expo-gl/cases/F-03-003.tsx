import { GLView, getWorkletContext, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { executeOnUIRuntimeSync } from 'react-native-reanimated';
import { useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import { assertCondition, assertHarmonyGL, waitMs } from '../helpers';

const hasWorkletContext = (contextId: number): boolean => {
  'worklet';
  return Boolean(getWorkletContext(contextId));
};

function probeWorkletRegistered(contextId: number): boolean | null {
  try {
    return executeOnUIRuntimeSync(hasWorkletContext)(contextId);
  } catch {
    return null;
  }
}

export default function GLLifecycleCleanupCase() {
  const spec = glCases['F-03-003'];
  const { state, run } = useCaseResult();
  const glViewRef = useRef<GLView | null>(null);
  const waiterRef = useRef<((contextId: number) => void) | null>(null);
  const waiterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mounted, setMounted] = useState(true);
  const [mountKey, setMountKey] = useState(1);
  const [activeContextId, setActiveContextId] = useState(0);
  const [history, setHistory] = useState<number[]>([]);

  useEffect(() => {
    return () => {
      waiterRef.current = null;
      if (waiterTimerRef.current !== null) {
        clearTimeout(waiterTimerRef.current);
        waiterTimerRef.current = null;
      }
    };
  }, []);

  function handleContextCreate(gl: ExpoWebGLRenderingContext) {
    const id = gl.contextId;
    gl.clearColor(0.08, 0.22, 0.34, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.endFrameEXP();

    setActiveContextId(id);
    setHistory(prev => (prev[prev.length - 1] === id ? prev : [...prev, id]));
    const waiter = waiterRef.current;
    if (waiter) {
      waiterRef.current = null;
      waiter(id);
    }
  }

  function waitForNextContext(timeoutMs = 5000): Promise<number> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiterTimerRef.current = null;
        if (waiterRef.current) {
          waiterRef.current = null;
          reject(new Error(`等待 GLView 重新挂载创建上下文超时（${timeoutMs}ms）。`));
        }
      }, timeoutMs);
      waiterTimerRef.current = timer;

      waiterRef.current = (id: number) => {
        clearTimeout(timer);
        waiterTimerRef.current = null;
        resolve(id);
      };
    });
  }

  function runLifecycleCheck() {
    void run(async () => {
      assertHarmonyGL();
      assertCondition(
        mounted && activeContextId > 0 && glViewRef.current !== null,
        '请等待首次 GLView 挂载完成再执行校验。'
      );

      const firstId = activeContextId;
      const unknownObjectDestroyed = await glViewRef.current.destroyObjectAsync({ id: 999999 });
      assertCondition(
        Platform.OS === 'ios'
          ? typeof unknownObjectDestroyed === 'boolean'
          : unknownObjectDestroyed === false,
        `未知对象 destroyObjectAsync({ id: 999999 }) 预期返回${Platform.OS === 'ios' ? '布尔值' : ' false'}，实际 ${String(unknownObjectDestroyed)}。`
      );

      // 卸载当前 GLView，触发原生 onDestroy -> detachSurface 释放上下文
      setMounted(false);
      setActiveContextId(0);
      await waitMs(350);

      const staleDestroy = await GLView.destroyContextAsync(firstId);
      assertCondition(
        staleDestroy === false,
        `卸载后旧上下文 #${firstId} 仍可被 destroyContextAsync 销毁，疑似存在泄漏。`
      );

      const workletAfterUnmount = probeWorkletRegistered(firstId);
      if (workletAfterUnmount !== null) {
        assertCondition(
          workletAfterUnmount === false,
          `卸载后 worklet 运行时中仍残留旧上下文 #${firstId}。`
        );
      }

      // 重新挂载 GLView，确认拿到严格递增的新 contextId
      const nextContextPromise = waitForNextContext();
      setMountKey(prev => prev + 1);
      setMounted(true);
      const secondId = await nextContextPromise;
      assertCondition(
        secondId > firstId,
        `重挂载后的 contextId 未严格递增：首次 #${firstId} → 重挂载 #${secondId}。`
      );

      const workletSummary = workletAfterUnmount === null ? '（跳过 worklet 探针）' : '，worklet 注册表已注销';
      return `生命周期闭环通过：首次 #${firstId} → 未知对象销毁=${String(unknownObjectDestroyed)} → 卸载后旧上下文自动释放（destroy=false${workletSummary}）→ 重挂载获得新上下文 #${secondId}。`;
    });
  }

  return (
    <GLCaseLayout spec={spec} state={state}>
      <View style={styles.glHost}>
        {mounted
          ? (
              <GLView
                key={`lifecycle-${mountKey}`}
                ref={(view) => {
                  glViewRef.current = view;
                }}
                enableExperimentalWorkletSupport
                onContextCreate={handleContextCreate}
                style={styles.glView}
              />
            )
          : (
              <View style={styles.unmountedBox}>
                <Text style={styles.unmountedText}>GLView 已卸载</Text>
              </View>
            )}
        <Text style={styles.glFoot}>
          {mounted
            ? (activeContextId > 0 ? `已挂载 · 当前上下文 #${activeContextId}` : '挂载中，等待 onContextCreate…')
            : '当前处于卸载状态'}
        </Text>
      </View>

      <DataRow label="当前挂载状态" value={mounted ? `已挂载（#${activeContextId || '-'}）` : '已卸载'} />
      <DataRow label="已分配 contextId 序列" value={history.length > 0 ? history.map(id => `#${id}`).join(' → ') : '无'} />

      <ActionRow>
        <ActionButton
          label={spec.action}
          disabled={!mounted || activeContextId === 0 || state.phase === 'running'}
          onPress={runLifecycleCheck}
        />
        <ActionButton
          label={mounted ? '手动卸载' : '手动重挂载'}
          tone="secondary"
          disabled={state.phase === 'running'}
          onPress={() => {
            if (mounted) {
              setMounted(false);
              setActiveContextId(0);
            } else {
              setMountKey(prev => prev + 1);
              setMounted(true);
            }
          }}
        />
      </ActionRow>

      <Note>
        视图卸载时 GLView 会自动释放底层 EGL/EXGL 上下文（HarmonyOS 通过 onSurfaceDestroy/detach 触发），同时 JS 侧注销 worklet 上下文表，确保反复进出页面不发生上下文泄漏。
      </Note>
    </GLCaseLayout>
  );
}

const styles = StyleSheet.create({
  glHost: {
    gap: 6,
  },
  glView: {
    backgroundColor: '#101010',
    borderRadius: 12,
    height: 170,
    overflow: 'hidden',
  },
  unmountedBox: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    height: 170,
    justifyContent: 'center',
  },
  unmountedText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  glFoot: {
    color: palette.muted,
    fontFamily: 'monospace',
    fontSize: 11,
  },
});
