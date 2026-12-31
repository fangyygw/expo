import type { SwiperRef } from '@expo/ui/ark-ui';
import { useRef, useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Swiper 支持指示点、循环轮播、自动播放、纵横方向切换、多页同屏（displayCount）、onChange 及 SwiperRef（showPrevious/showNext/changeIndex）。';

const SLIDES = [
  { title: '轮播卡片 1', desc: 'ArkUI 原生 Swiper 硬件加速滑屏', bg: '#0a59f7' },
  { title: '轮播卡片 2', desc: '支持自动播放与无缝循环 loop', bg: '#0f766e' },
  { title: '轮播卡片 3', desc: '支持 displayCount=2 多卡同屏', bg: '#7c3aed' },
  { title: '轮播卡片 4', desc: '支持 SwiperRef 命令式翻页', bg: '#d97706' },
];

export default function ArkUISwiperCase() {
  const swiperRef = useRef<SwiperRef>(null);
  const [index, setIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [vertical, setVertical] = useState(false);
  const [displayCount, setDisplayCount] = useState(1);

  return (
    <ArkUiCaseShell
      componentName="Swiper"
      title="Swiper 原生轮播容器（自动播放 / 纵横 / Ref 控制）"
      steps={[
        '左右滑动轮播卡片，观察底部圆点指示器与「当前索引」同步更新。',
        '点击「上一页」「下一页」「跳到第 4 页」验证 SwiperRef 命令式翻页。',
        '点击「开启自动播放 / 停止自动播放」「切为纵向 / 切为横向」「切为同屏 2 张 / 切为同屏 1 张」，观察轮播行为变化。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Swiper === 'function', 'ArkUI.Swiper 未正确导出');
        assertResult(swiperRef.current !== null, 'SwiperRef 未挂载');
        return `Swiper index=${index} · autoPlay=${String(autoPlay)} · vertical=${String(vertical)} · displayCount=${displayCount}`;
      }}>
      <ChipRow>
        <ActionButton label="上一页" onPress={() => swiperRef.current?.showPrevious()} />
        <ActionButton label="下一页" onPress={() => swiperRef.current?.showNext()} />
        <ActionButton label="跳到第 4 页" onPress={() => swiperRef.current?.changeIndex(3, true)} />
        <ActionButton
          label={autoPlay ? '停止自动播放' : '开启自动播放'}
          onPress={() => setAutoPlay((v) => !v)}
        />
        <ActionButton
          label={vertical ? '切为横向' : '切为纵向'}
          onPress={() => setVertical((v) => !v)}
        />
        <ActionButton
          label={displayCount === 1 ? '切为同屏 2 张' : '切为同屏 1 张'}
          onPress={() => setDisplayCount((n) => (n === 1 ? 2 : 1))}
        />
      </ChipRow>

      <ArkUI.Host style={{ height: 170 }}>
        <ArkUI.Swiper
          ref={swiperRef}
          index={index}
          autoPlay={autoPlay}
          interval={2000}
          indicator
          loop
          duration={350}
          vertical={vertical}
          itemSpace={displayCount > 1 ? 10 : 0}
          displayCount={displayCount}
          onChange={setIndex}
          modifiers={[ArkModifiers.width('100%'), ArkModifiers.height('100%')]}>
          {SLIDES.map((slide) => (
            <ArkUI.Column
              key={slide.title}
              space={6}
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.width('100%'),
                ArkModifiers.height('100%'),
                ArkModifiers.padding(16),
                ArkModifiers.backgroundColor(slide.bg),
                ArkModifiers.borderRadius(14),
              ]}>
              <ArkUI.Text fontSize={18} fontWeight="bold" fontColor="#ffffff">
                {slide.title}
              </ArkUI.Text>
              <ArkUI.Text fontSize={13} fontColor="#f1f5f9" textAlign="center">
                {slide.desc}
              </ArkUI.Text>
            </ArkUI.Column>
          ))}
        </ArkUI.Swiper>
      </ArkUI.Host>

      <DataRow
        label="当前页 / 模式"
        value={`${index + 1}/${SLIDES.length} · ${vertical ? '纵向' : '横向'} · autoPlay=${String(autoPlay)}`}
      />
    </ArkUiCaseShell>
  );
}
