import { CaseResult, useCaseResult } from '@/src/registry';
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
      if (active.includes(tag)) {
        await ScreenCapture.allowScreenCaptureAsync(tag);
        setActive(values => values.filter(value => value !== tag));
        return `已释放 ${tag}。`;
      }
      await ScreenCapture.preventScreenCaptureAsync(tag);
      setActive(values => [...values, tag]);
      return `已启用 ${tag}。`;
    });
    pending.current = operation;
    void operation.finally(() => { pending.current = undefined; });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>执行系统截图可以保存当前画面。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>启用两个标签，依次释放，每步尝试截图。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>第一个释放后仍受保护，第二个释放后恢复截图。</Text>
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
        <CaseResult expected="第一个释放后仍受保护，第二个释放后恢复截图。" state={state} manual />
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
