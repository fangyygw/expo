import {
  Children,
  isValidElement,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import {
  wrapNativeEvent,
  type PagerViewProps,
  type PageScrollStateChangedEventData,
} from './types';

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;
type State = PageScrollStateChangedEventData['pageScrollState'];

export function PagerView({
  ref,
  children,
  initialPage = 0,
  scrollEnabled = true,
  layoutDirection = 'ltr',
  pageMargin = 0,
  offscreenPageLimit,
  onPageSelected,
  onPageScroll,
  onPageScrollStateChanged,
  style,
  onLayout,
  ...props
}: PagerViewProps) {
  const pages = Children.toArray(children);
  const max = Math.max(0, pages.length - 1);
  const rtl = layoutDirection === 'rtl';
  const [page, setPage] = useState(() => Math.min(max, Math.max(0, Math.trunc(initialPage))));
  const [enabled, setEnabled] = useState(scrollEnabled);
  const [width, setWidth] = useState(0);
  const scroll = useRef<ScrollView>(null);
  const phase = useRef<State>('idle');
  const lastReported = useRef<number | null>(null);
  const offset = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const logical = (n: number) => (rtl ? max - n : n);
  const stride = width + Math.max(pageMargin, 0);
  const report = (n: number) => {
    setPage(n);
    if (pages.length && lastReported.current !== n) {
      lastReported.current = n;
      onPageSelected?.(wrapNativeEvent({ position: n }));
    }
  };
  function transition(next: State) {
    if (next === phase.current) return;
    phase.current = next;
    onPageScrollStateChanged?.(wrapNativeEvent({ pageScrollState: next }));
  }
  function finish(x: number) {
    clearTimeout(timer.current);
    offset.current = x;
    report(logical(Math.max(0, Math.min(max, Math.round(x / stride)))));
    transition('idle');
  }
  // RNOH may omit momentum events on a short drag or an imperative scroll.
  function settle() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => finish(offset.current), 180);
  }
  useEffect(() => setEnabled(scrollEnabled), [scrollEnabled]);
  useLayoutEffect(() => {
    if (!width || !pages.length) return;
    const next = Math.min(page, max);
    offset.current = logical(next) * stride;
    scroll.current?.scrollTo({ x: offset.current, animated: false });
    report(next);
    return () => clearTimeout(timer.current);
    // Only align on viewport/data changes, never while a swipe is in progress.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, stride, pages.length, rtl]);
  function move(n: number, animated: boolean) {
    if (!Number.isInteger(n) || n < 0 || n > max || !pages.length) return;
    if (!width) {
      setPage(n);
      return;
    }
    const x = logical(n) * stride;
    if (animated && Math.abs(offset.current - x) > 0.5) {
      transition('settling');
      settle();
    } else finish(x);
    scroll.current?.scrollTo({ x, animated });
  }
  useImperativeHandle(ref, () => ({
    setPage: (n) => move(n, true),
    setPageWithoutAnimation: (n) => move(n, false),
    setScrollEnabled: setEnabled,
  }));
  function onScroll({ nativeEvent }: ScrollEvent) {
    if (!width) return;
    offset.current = nativeEvent.contentOffset.x;
    const progress = Math.min(max, Math.max(0, logical(offset.current / stride)));
    const position = Math.floor(progress);
    onPageScroll?.(wrapNativeEvent({ position, offset: progress - position }));
    if (phase.current === 'settling') settle();
  }
  return (
    <View
      {...props}
      style={[{ overflow: 'hidden' }, style]}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
        onLayout?.(event);
      }}>
      {width > 0 && (
        <ScrollView
          ref={scroll}
          horizontal
          pagingEnabled
          scrollEnabled={enabled}
          style={{ width: stride, direction: 'ltr' }}
          contentContainerStyle={{ height: '100%' }}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onScrollBeginDrag={() => {
            clearTimeout(timer.current);
            transition('dragging');
          }}
          onScrollEndDrag={(e) => {
            offset.current = e.nativeEvent.contentOffset.x;
            transition('settling');
            settle();
          }}
          onMomentumScrollBegin={() => {
            transition('settling');
            settle();
          }}
          onMomentumScrollEnd={(e) => finish(e.nativeEvent.contentOffset.x)}>
          {(rtl ? pages.reverse() : pages).map((child, i) => (
            <View
              key={isValidElement(child) ? child.key : logical(i)}
              style={{
                width: stride,
                height: '100%',
                paddingRight: stride - width,
                direction: layoutDirection,
              }}
              accessibilityElementsHidden={logical(i) !== page}
              importantForAccessibility={logical(i) === page ? 'auto' : 'no-hide-descendants'}>
              {(offscreenPageLimit == null ||
                offscreenPageLimit < 0 ||
                Math.abs(logical(i) - page) <= Math.max(1, offscreenPageLimit)) && (
                <View style={{ flex: 1 }}>{child}</View>
              )}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
