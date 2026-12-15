import { BottomSheet, Picker } from '@expo/ui';
import { useState } from 'react';
import { ActionButton, DataRow, Note, Panel } from '../../ui';
import { ProbeCase } from '../../validation/CaseUI';

export default function TestCase() {
  const [value, setValue] = useState(20);
  const [enabled, setEnabled] = useState(true);
  const [visible, setVisible] = useState(false);
  const [changes, setChanges] = useState(0);
  const [dismissals, setDismissals] = useState(0);
  function dismiss() {
    setVisible(false);
    setDismissals((n) => n + 1);
  }
  return (
    <>
      <Panel eyebrow="Picker" title="滚轮与菜单同步">
        <Note>滚动选择时长，核对下方菜单与数值同步。禁用后两种控件均不能修改选择。</Note>
        {(['wheel', 'menu'] as const).map((appearance) => (
          <Picker<number>
            key={appearance}
            testID={'picker-' + appearance}
            appearance={appearance}
            selectedValue={value}
            enabled={enabled}
            onValueChange={(next) => {
              if (next !== value) {
                setValue(next);
                setChanges((n) => n + 1);
              }
            }}>
            {[10, 20, 30, 45, 60].map((minutes) => (
              <Picker.Item key={minutes} value={minutes} label={minutes + ' 分钟'} />
            ))}
          </Picker>
        ))}
        <DataRow label="当前时长" value={value + ' 分钟'} />
        <DataRow label="变更次数" value={String(changes)} />
        <ActionButton
          label={enabled ? '禁用选择' : '启用选择'}
          onPress={() => setEnabled(!enabled)}
        />
      </Panel>
      <Panel eyebrow="BottomSheet" title="拖动切换停靠点">
        <Note>
          从半屏向上拖动到八成高度或全屏。向下拖过最低位置、点击遮罩或按系统返回键，关闭次数应只增加一次。
        </Note>
        <ActionButton label="打开多档弹层" onPress={() => setVisible(true)} />
        <DataRow label="关闭次数" value={String(dismissals)} />
        <BottomSheet
          isPresented={visible}
          snapPoints={['half', { fraction: 0.8 }, 'full']}
          onDismiss={dismiss}>
          <Note>拖动顶部横条切换高度。当前选择为 {value} 分钟。</Note>
          <ActionButton label="关闭弹层" onPress={dismiss} />
        </BottomSheet>
      </Panel>
      <ProbeCase moduleId="expo-ui" index={0} />
    </>
  );
}
