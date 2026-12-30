import { requireNativeView } from 'expo';
import {
  Children,
  isValidElement,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { requireNativeComponent, StyleSheet, View, type ViewProps } from 'react-native';

import {
  wrapNativeEvent,
  type PagerViewProps,
  type PageScrollStateChangedEventData,
} from './types';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');

type ExpoSurfaceProps = ViewProps & {
  expoName: string;
  expoProps: Record<string, unknown>;
  expoViewId: string;
};

type ScrollState = PageScrollStateChangedEventData['pageScrollState'];

let pagerCounter = 0;

function getExpoSurface(): ComponentType<ExpoSurfaceProps> {
  const g = globalThis as { __expoSurfaceComp?: ComponentType<ExpoSurfaceProps> };
  if (!g.__expoSurfaceComp) {
    g.__expoSurfaceComp = requireNativeComponent<ExpoSurfaceProps>('ExpoSurface');
  }
  return g.__expoSurfaceComp;
}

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
  const prefixRef = useRef('');
  if (!prefixRef.current) prefixRef.current = 'expo_ui_pager_' + ++pagerCounter;

  const [page, setPage] = useState(() => Math.min(max, Math.max(0, Math.trunc(initialPage))));
  const [enabled, setEnabled] = useState(scrollEnabled);
  const [moveGen, setMoveGen] = useState(0);
  const [animated, setAnimated] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const lastReported = useRef<number | null>(null);
  const phase = useRef<ScrollState>('idle');

  useEffect(() => setEnabled(scrollEnabled), [scrollEnabled]);

  useEffect(() => {
    if (pages.length > 0 && page > max) {
      report(max);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [max, pages.length]);

  const report = (n: number) => {
    const clamped = Math.max(0, Math.min(max, n));
    setPage(clamped);
    if (pages.length && lastReported.current !== clamped) {
      lastReported.current = clamped;
      onPageSelected?.(wrapNativeEvent({ position: clamped }));
    }
  };

  function move(n: number, useAnimation: boolean) {
    if (!Number.isInteger(n) || n < 0 || n > max || !pages.length) return;
    setAnimated(useAnimation);
    setPage(n);
    setMoveGen((gen) => gen + 1);
    report(n);
  }

  const moveRef = useRef(move);
  moveRef.current = move;
  useImperativeHandle(
    ref,
    () => ({
      setPage: (n) => moveRef.current(n, true),
      setPageWithoutAnimation: (n) => moveRef.current(n, false),
      setScrollEnabled: setEnabled,
    }),
    []
  );

  const slotIds = pages.map((child, idx) => {
    const rawKey = isValidElement(child) && child.key != null ? String(child.key) : String(idx);
    const safeKey = rawKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    return `${prefixRef.current}_${idx}_${safeKey}`;
  });
  const Surface = getExpoSurface();
  const ready = size.width > 0 && size.height > 0 && pages.length > 0;
  return (
    <View
      {...props}
      style={[{ overflow: 'hidden' }, style ?? { flex: 1 }]}
      onLayout={(event) => {
        const layout = event.nativeEvent.layout;
        setSize((prev) =>
          prev.width === layout.width && prev.height === layout.height
            ? prev
            : { width: layout.width, height: layout.height }
        );
        onLayout?.(event);
      }}>
      {ready &&
        pages.map((child, idx) => {
          const shouldRender =
            offscreenPageLimit == null ||
            offscreenPageLimit < 0 ||
            Math.abs(idx - page) <= Math.max(1, offscreenPageLimit);
          return (
            <Surface
              key={slotIds[idx]}
              nativeID={slotIds[idx]}
              expoName="ExpoUI_Control"
              expoViewId=""
              expoProps={{ kind: 'slot' }}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: size.width,
                height: size.height,
              }}>
              {shouldRender ? (
                <View
                  style={{ flex: 1, direction: layoutDirection }}
                  accessibilityElementsHidden={idx !== page}
                  importantForAccessibility={idx === page ? 'auto' : 'no-hide-descendants'}>
                  {child}
                </View>
              ) : null}
            </Surface>
          );
        })}
      {ready && (
        <Control
          kind="pager"
          slotIds={slotIds}
          value={page}
          openGeneration={moveGen}
          pageAnimated={animated}
          pageMargin={Math.max(0, pageMargin)}
          offscreenPageLimit={offscreenPageLimit ?? 1}
          disabled={!enabled}
          mode={layoutDirection}
          style={StyleSheet.absoluteFill}
          onValueChange={({ nativeEvent }: { nativeEvent: number }) => {
            if (!Number.isInteger(nativeEvent)) return;
            report(nativeEvent);
          }}
          onPageScroll={({ nativeEvent }: { nativeEvent: { position: number; offset: number } }) => {
            onPageScroll?.(wrapNativeEvent(nativeEvent));
          }}
          onPageScrollStateChanged={({ nativeEvent }: { nativeEvent: ScrollState }) => {
            if (nativeEvent !== phase.current) {
              phase.current = nativeEvent;
              onPageScrollStateChanged?.(wrapNativeEvent({ pageScrollState: nativeEvent }));
            }
          }}
        />
      )}
    </View>
  );
}
