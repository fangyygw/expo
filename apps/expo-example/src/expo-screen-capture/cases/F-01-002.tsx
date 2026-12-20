import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';
import * as ScreenCapture from 'expo-screen-capture';

const tags = ['expo-screen-capture-case-a', 'expo-screen-capture-case-b'];

export default function CaptureTagsCase() {
  const [active, setActive] = useState<string[]>([]);
  const pending = useRef<Promise<string | undefined>>(undefined);
  const { state, run } = useCaseResult();

  useEffect(() => () => {
    void Promise.resolve(pending.current).finally(() => {
      for (const tag of tags) void ScreenCapture.allowScreenCaptureAsync(tag).catch(console.warn);
    });
  }, []);

  function toggle(tag: string) {
    if (pending.current) return;
    const operation = run(async () => {
      if (!(await ScreenCapture.isAvailableAsync())) {
        throw new CaseConditionError('当前环境未提供屏幕捕获保护能力。');
      }
      if (active.includes(tag)) {
        await ScreenCapture.allowScreenCaptureAsync(tag);
        const remaining = active.filter(value => value !== tag);
        setActive(remaining);
        return `已释放 ${tag}；剩余保护标签：${remaining.length > 0 ? remaining.join('、') : '无（窗口保护已解除）'}。`;
      }
      await ScreenCapture.preventScreenCaptureAsync(tag);
      const next = [...active, tag];
      setActive(next);
      return `已启用 ${tag}；当前保护标签（${next.length}）：${next.join('、')}。`;
    });
    pending.current = operation;
    void operation.finally(() => { pending.current = undefined; });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>设备支持系统截图，且未在其他页面残留截图保护标签。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 依次点击「启用标签 1」和「启用标签 2」，确认已启用 2 个标签。\n2. 尝试系统截图（应被系统拦截或呈隐私黑屏）。\n3. 点击「释放标签 1」后再次截图（仍应受保护）。\n4. 点击「释放标签 2」后再次截图（应恢复正常截图）。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>前置接口调用成功；释放第 1 个标签后仍受保护，释放全部标签后恢复正常截图（退出页面时自动清理）。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="标签操作">
        <DataRow label="已启用标签" value={active.join('、') || '无'} />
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
          expected="第一个释放后仍受保护，第二个释放后恢复截图。"
          state={state}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
