import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { MenuView } from '@expo/ui/community/menu';
import { PagerView } from '@expo/ui/community/pager-view';
import { Picker as CommunityPicker } from '@expo/ui/community/picker';
import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { Slider as CommunitySlider } from '@expo/ui/community/slider';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Community 兼容控件（Slider、Picker、SegmentedControl、MenuView、PagerView、DateTimePicker）均在 HarmonyOS 正常渲染并响应交互。';

export default function CommunityControlsCase() {
  const { state, run } = useCaseResult();
  const [sliderVal, setSliderVal] = useState(40);
  const [city, setCity] = useState('shanghai');
  const [segmentIndex, setSegmentIndex] = useState(0);
  const [menuAction, setMenuAction] = useState('未选择');
  const [pageIndex, setPageIndex] = useState(0);
  const [date, setDate] = useState(() => new Date(2026, 5, 15, 10, 30));

  async function verify() {
    const components = [
      CommunitySlider,
      CommunityPicker,
      SegmentedControl,
      MenuView,
      PagerView,
      DateTimePicker,
    ];
    assertResult(
      components.every((item) => typeof item === 'function'),
      '部分 @expo/ui/community/* 控件未正确导出'
    );
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return (
      `前置断言通过（6 个 community 控件导出完整）\n` +
      `Slider=${sliderVal} · Picker=${city} · Segmented=${segmentIndex}\n` +
      `Menu=${menuAction} · Pager=${pageIndex} · Date=${y}-${m}-${d}`
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在 HarmonyOS 设备上运行示例应用。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 依次拖动社区 Slider、切换下拉 Picker、点按分段控件、点击菜单按钮并选择动作、左右滑动 PagerView、调整内联日期选择器。'}
          </Text>
          <Text style={styles.text}>{'2. 点击「记录社区控件状态」，核对读数与目检效果。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Community 兼容控件">
        <CommunitySlider
          minimumValue={0}
          maximumValue={100}
          step={5}
          value={sliderVal}
          onValueChange={setSliderVal}
        />
        <CommunityPicker selectedValue={city} onValueChange={(value) => setCity(String(value))}>
          <CommunityPicker.Item label="上海" value="shanghai" />
          <CommunityPicker.Item label="北京" value="beijing" />
          <CommunityPicker.Item label="深圳" value="shenzhen" />
        </CommunityPicker>
        <SegmentedControl
          values={['概览', '详情', '设置']}
          selectedIndex={segmentIndex}
          onChange={(event) => setSegmentIndex(event.nativeEvent.selectedSegmentIndex)}
        />
        <MenuView
          title="操作菜单"
          actions={[
            { id: 'copy', title: '复制链接' },
            { id: 'share', title: '分享内容' },
          ]}
          onPressAction={({ nativeEvent }) => setMenuAction(nativeEvent.event)}>
          <View style={styles.menuTrigger}>
            <Text style={styles.menuTriggerText}>点击打开 MenuView（当前：{menuAction}）</Text>
          </View>
        </MenuView>
        <PagerView
          style={styles.pager}
          initialPage={0}
          onPageSelected={(e) => setPageIndex(e.nativeEvent.position)}>
          <View key="p0" style={[styles.pageCard, { backgroundColor: '#EFF6FF' }]}>
            <Text style={styles.pageText}>Pager 第 1 页（向左滑动）</Text>
          </View>
          <View key="p1" style={[styles.pageCard, { backgroundColor: '#ECFDF5' }]}>
            <Text style={styles.pageText}>Pager 第 2 页（向右滑回）</Text>
          </View>
        </PagerView>
        <DateTimePicker
          value={date}
          mode="date"
          presentation="inline"
          onValueChange={(_event, selected) => {
            if (selected) setDate(selected);
          }}
        />
        <DataRow label="Slider / Picker" value={`${sliderVal} / ${city}`} />
        <DataRow label="Segmented / Pager / Menu" value={`${segmentIndex} / ${pageIndex} / ${menuAction}`} />
        <ActionButton
          label="记录社区控件状态"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  menuTrigger: {
    borderColor: '#D0D5DD',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  menuTriggerText: { color: '#111827', fontSize: 13 },
  pager: { height: 72, width: '100%' },
  pageCard: {
    alignItems: 'center',
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
  },
  pageText: { color: '#1F2937', fontSize: 13, fontWeight: '600' },
});
