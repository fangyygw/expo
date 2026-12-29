import { MenuView, type MenuComponentRef } from '@expo/ui/community/menu';
import { PagerView, type PagerViewRef } from '@expo/ui/community/pager-view';
import { Picker as CommunityPicker, type PickerRef } from '@expo/ui/community/picker';
import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { Slider as CommunitySlider } from '@expo/ui/community/slider';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Slider（含 lowerLimit/upperLimit/step）、Picker（含 Ref）、SegmentedControl（含 tintColor）、MenuView（含嵌套 subactions/destructive/state/ref.show）与 PagerView（含 setPage/setScrollEnabled）均正常响应。';

export default function CommunityControlsSuiteCase() {
  const { state, run } = useCaseResult();
  const pickerRef = useRef<PickerRef>(null);
  const menuRef = useRef<MenuComponentRef>(null);
  const pagerRef = useRef<PagerViewRef>(null);
  const [sliderVal, setSliderVal] = useState(40);
  const [city, setCity] = useState('shanghai');
  const [segmentIndex, setSegmentIndex] = useState(0);
  const [segmentVal, setSegmentVal] = useState('概览');
  const [menuAction, setMenuAction] = useState('未选择');
  const [pageIndex, setPageIndex] = useState(0);
  const [pagerLocked, setPagerLocked] = useState(false);
  const pageSelectedCountRef = useRef(0);

  async function verify() {
    const components = [
      CommunitySlider,
      CommunityPicker,
      SegmentedControl,
      MenuView,
      PagerView,
    ];
    assertResult(
      components.every((item) => typeof item === 'function'),
      '部分 @expo/ui/community/* 控件未正确导出'
    );
    const beforePageEvents = pageSelectedCountRef.current;
    pagerRef.current?.setPage(1);
    await new Promise((r) => setTimeout(r, 250));
    pagerRef.current?.setPageWithoutAnimation(0);
    await new Promise((r) => setTimeout(r, 120));
    assertResult(
      pageSelectedCountRef.current > beforePageEvents,
      'PagerView Ref 切换页面后未收到 onPageSelected 回调'
    );
    return (
      `前置断言通过（5 个社区组件导出完整，已完成 PagerView Ref 切换，onPageSelected+${pageSelectedCountRef.current - beforePageEvents}）\n` +
      `Slider=${sliderVal}（限制 20..80）· Picker=${city}\n` +
      `Segmented=${segmentIndex}(${segmentVal}) · Menu=${menuAction} · Pager=${pageIndex}`
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在真机或模拟器上运行示例应用（iOS / Android / HarmonyOS）。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 拖动 Slider 验证 20–80 限位与步进 5；点击「聚焦 Picker」或直接点选下拉列表切换城市。'}
          </Text>
          <Text style={styles.text}>
            {'2. 切换分段控件，打开 MenuView 并测试二级子菜单（更多操作 → 缩放）、勾选项与危险项；使用按钮切换 PagerView 页面并测试锁定滑动。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Slider / Picker / Segmented / Menu / Pager">
        <CommunitySlider
          minimumValue={0}
          maximumValue={100}
          lowerLimit={20}
          upperLimit={80}
          step={5}
          minimumTrackTintColor="#2563EB"
          maximumTrackTintColor="#CBD5E1"
          thumbTintColor="#1D4ED8"
          value={sliderVal}
          onValueChange={setSliderVal}
        />
        <ActionRow>
          <CommunityPicker
            ref={pickerRef}
            style={styles.picker}
            selectedValue={city}
            onValueChange={(value) => setCity(String(value))}>
            <CommunityPicker.Item label="上海" value="shanghai" />
            <CommunityPicker.Item label="北京" value="beijing" />
            <CommunityPicker.Item label="深圳（禁用）" value="shenzhen" enabled={false} />
            <CommunityPicker.Item label="杭州" value="hangzhou" />
          </CommunityPicker>
          <ActionButton
            label="聚焦 Picker"
            tone="secondary"
            onPress={() => pickerRef.current?.focus()}
          />
        </ActionRow>
        <SegmentedControl
          values={['概览', '详情', '设置']}
          selectedIndex={segmentIndex}
          tintColor="#2563EB"
          onChange={(event) => setSegmentIndex(event.nativeEvent.selectedSegmentIndex)}
          onValueChange={(val) => setSegmentVal(val)}
        />
        <ActionRow>
          <MenuView
            ref={menuRef}
            title="操作菜单"
            actions={[
              { id: 'copy', title: '复制链接', state: menuAction === 'copy' ? 'on' : 'off' },
              {
                id: 'more',
                title: '更多操作',
                subactions: [
                  { id: 'zoom-in', title: '放大预览' },
                  { id: 'zoom-out', title: '缩小预览' },
                ],
              },
              {
                id: 'delete',
                title: '删除记录',
                attributes: { destructive: true },
              },
            ]}
            onPressAction={({ nativeEvent }) => setMenuAction(nativeEvent.event)}>
            <View style={styles.menuTrigger}>
              <Text style={styles.menuTriggerText}>点击打开 MenuView（当前：{menuAction}）</Text>
            </View>
          </MenuView>
          <ActionButton
            label="Ref 打开菜单"
            tone="secondary"
            onPress={() => menuRef.current?.show()}
          />
        </ActionRow>
        <PagerView
          ref={pagerRef}
          style={styles.pager}
          initialPage={0}
          pageMargin={8}
          scrollEnabled={!pagerLocked}
          onPageSelected={(e) => {
            pageSelectedCountRef.current += 1;
            setPageIndex(e.nativeEvent.position);
          }}>
          <View key="p0" style={[styles.pageCard, { backgroundColor: '#EFF6FF' }]}>
            <Text style={styles.pageText}>Pager 第 1 页（向左滑动）</Text>
          </View>
          <View key="p1" style={[styles.pageCard, { backgroundColor: '#ECFDF5' }]}>
            <Text style={styles.pageText}>Pager 第 2 页（向右滑回）</Text>
          </View>
        </PagerView>
        <ActionRow>
          <ActionButton
            label="跳到第 2 页"
            tone="secondary"
            onPress={() => pagerRef.current?.setPage(1)}
          />
          <ActionButton
            label="无动画回第 1 页"
            tone="secondary"
            onPress={() => pagerRef.current?.setPageWithoutAnimation(0)}
          />
          <ActionButton
            label={pagerLocked ? '解锁滑动' : '锁定滑动'}
            tone="secondary"
            onPress={() => {
              const next = !pagerLocked;
              setPagerLocked(next);
              pagerRef.current?.setScrollEnabled(!next);
            }}
          />
        </ActionRow>
        <DataRow label="Slider / Picker" value={`${sliderVal} / ${city}`} />
        <DataRow
          label="Segmented / Pager / Menu"
          value={`${segmentIndex}(${segmentVal}) / ${pageIndex} / ${menuAction}`}
        />
        <ActionButton
          label="验证社区组件套件"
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
  picker: { flex: 1 },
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
