import { CaseResult, useCaseResult } from '@/src/registry';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { StyleSheet, Text, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { activateKeepAwakeAsync, deactivateKeepAwake, isAvailableAsync } from 'expo-keep-awake';

const tags = ['expo-keep-awake-case-a', 'expo-keep-awake-case-b'];
const expected = '原生常亮状态随双标签引用计数正确切换，且释放一个仍常亮、释放全部后恢复自动熄屏。';

type NativeKeepAwake = {
  isActivated?: () => Promise<boolean>;
};

async function readNativeActivated(): Promise<boolean | null> {
  const native = requireOptionalNativeModule<NativeKeepAwake>('ExpoKeepAwake');
  if (typeof native?.isActivated === 'function') {
    return await native.isActivated();
  }
  return null;
}

export default function KeepAwakeTagsCase() {
  const [active, setActive] = useState<string[]>([]);
  const [nativeActive, setNativeActive] = useState<string>('未查询');
  const pending = useRef<Promise<string | undefined>>(undefined);
  const { state, run } = useCaseResult();

  useEffect(
    () => () => {
      void Promise.resolve(pending.current).finally(() => {
        for (const tag of tags) void deactivateKeepAwake(tag).catch(console.warn);
      });
    },
    []
  );

  function enqueue(work: () => Promise<string>) {
    if (pending.current) return;
    const operation = run(work);
    pending.current = operation;
    void operation.finally(() => {
      pending.current = undefined;
    });
  }

  function toggle(tag: string) {
    enqueue(async () => {
      if (!(await isAvailableAsync())) {
        throw new Error('isAvailableAsync() 返回 false，无法执行常亮测试。');
      }
      if (active.includes(tag)) {
        const remaining = active.filter((value) => value !== tag);
        await deactivateKeepAwake(tag);
        setActive(remaining);
        const activated = await readNativeActivated();
        if (activated !== null) {
          setNativeActive(String(activated));
          if (remaining.length > 0 && !activated) {
            throw new Error(`释放 ${tag} 后仍有 ${remaining.length} 个标签，但原生 isActivated=false。`);
          }
        }
        return `已释放 ${tag}（剩余标签 ${remaining.length} 个${activated === null ? '' : `，原生 isActivated=${activated}`}）。`;
      }
      await activateKeepAwakeAsync(tag);
      const next = [...active, tag];
      setActive(next);
      const activated = await readNativeActivated();
      if (activated !== null) {
        setNativeActive(String(activated));
        if (!activated) {
          throw new Error(`启用 ${tag} 后原生 isActivated 应为 true，实际为 false。`);
        }
      }
      return `已启用 ${tag}（当前标签 ${next.length} 个${activated === null ? '' : `，原生 isActivated=${activated}`}）。`;
    });
  }

  function runRefCountCheck() {
    enqueue(async () => {
      if (!(await isAvailableAsync())) {
        throw new Error('isAvailableAsync() 返回 false，无法执行常亮测试。');
      }
      const before = await readNativeActivated();
      const tagA = 'expo-keep-awake-ref-a';
      const tagB = 'expo-keep-awake-ref-b';
      await activateKeepAwakeAsync(tagA);
      try {
        const afterA = await readNativeActivated();
        if (afterA === false) throw new Error('启用 tagA 后原生常亮未激活。');
        await activateKeepAwakeAsync(tagB);
        try {
          await deactivateKeepAwake(tagA);
          const afterReleaseA = await readNativeActivated();
          if (afterReleaseA === false) {
            throw new Error('释放 tagA 后 tagB 仍未释放，但原生常亮提前关闭。');
          }
          await deactivateKeepAwake(tagB);
          const afterReleaseB = await readNativeActivated();
          if (before !== null && afterReleaseB !== before) {
            throw new Error(`全部释放后原生常亮状态未恢复（预期 ${before}，实际 ${afterReleaseB}）。`);
          }
          if (afterReleaseB !== null) setNativeActive(String(afterReleaseB));
          return `前置断言通过：初始=${String(before)} → 启用A=${String(afterA)} → 启用B并释放A=${String(afterReleaseA)} → 释放B后恢复=${String(afterReleaseB)}`;
        } finally {
          await deactivateKeepAwake(tagB);
        }
      } finally {
        await deactivateKeepAwake(tagA);
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>{'系统已设置较短的自动熄屏时间（如 15–30 秒），且关闭开发者常亮选项。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>{'1. 可先点击「自动校验双标签引用计数」，程序将自动断言 A+B 激活、释放 A 仍常亮、释放 B 恢复。'}</Text>
          <Text style={styles.specText}>{'2. 点击「启用标签 1」和「启用标签 2」，再依次点击释放，每次静置观察屏幕是否保持点亮或恢复自动熄屏。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{`• ${expected}`}</Text>
          <Text style={styles.specText}>{'• 离开本页时自动清理所有未释放测试标签。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="标签操作">
        <DataRow label="已启用标签" value={active.join('、') || '无'} />
        <DataRow label="原生常亮状态" value={nativeActive} />
        <ActionRow>
          <ActionButton
            label="自动校验双标签引用计数"
            disabled={state.phase === 'running'}
            onPress={runRefCountCheck}
          />
        </ActionRow>
        <ActionRow>
          {tags.map((tag, index) => (
            <ActionButton
              key={tag}
              label={`${active.includes(tag) ? '释放' : '启用'}标签 ${index + 1}`}
              disabled={state.phase === 'running'}
              onPress={() => toggle(tag)}
            />
          ))}
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={state}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  specHeading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  specText: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
