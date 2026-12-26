import { requireNativeViewManager } from 'expo-modules-core';
import { useState, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  View,
  PixelRatio,
  StyleSheet,
  type ImageSourcePropType,
  type ViewStyle,
} from 'react-native';

import type { ImageNativeProps, ImageSource, ImageTransition } from './Image.types';
import {
  cacheImage,
  displayUri,
  hashUri,
  inferMediaType,
  resolveCachedImage,
} from './ImageModule.harmony';
import { selectSource, imageFrame } from './utils/harmonyLayout';

type Loaded = {
  width: number;
  height: number;
  isAnimated?: boolean;
  mediaType?: string | null;
};

type Resolved = {
  uri: string;
  headers?: Record<string, string>;
  cacheType?: 'memory' | 'disk';
};

type TransitionStyles = {
  outgoingStyle?: Animated.WithAnimatedObject<ViewStyle>;
  incomingStyle: Animated.WithAnimatedObject<ViewStyle>;
};

type LayerTransition = {
  duration: number;
  timing?: ImageTransition['timing'];
  styles: TransitionStyles;
};

type RenderLayer = {
  id: number;
  url: string;
  result: Resolved;
  isAnimated: boolean;
  anim: Animated.Value;
  loaded?: Loaded;
  transition?: LayerTransition;
  transitionStarted?: boolean;
};

const Animation = requireNativeViewManager<{
  style: import('react-native').StyleProp<ViewStyle>;
  uri: string;
  headers?: Record<string, string>;
  paused: boolean;
  onAnimationLoad: (event: { nativeEvent: Loaded }) => void;
  onAnimationError: (event: { nativeEvent: string }) => void;
}>('ExpoImage', 'Animation');

const SUPPORTED_URI_SCHEME =
  /^(https?:|file:|data:|asset:|rawfile:|resource:|datashare:|content:|\/)/i;

function animated(source?: ImageSource) {
  return source?.isAnimated ?? /([.]gif(?:$|[?#])|^data:image\/gif;)/i.test(source?.uri ?? '');
}

function mode(fit: ImageNativeProps['contentFit']) {
  return fit === 'fill'
    ? 'stretch'
    : fit === 'none'
      ? 'center'
      : fit === 'scale-down'
        ? 'contain'
        : (fit ?? 'cover');
}

function resolveEasing(timing?: ImageTransition['timing']) {
  switch (timing) {
    case 'linear':
      return Easing.linear;
    case 'ease-in':
      return Easing.in(Easing.ease);
    case 'ease-out':
      return Easing.out(Easing.ease);
    case 'ease-in-out':
    default:
      return Easing.inOut(Easing.ease);
  }
}

function buildTransitionStyles(
  progress: Animated.Value,
  effect: ImageTransition['effect'],
  hasOutgoing: boolean,
  boxHeight: number
): TransitionStyles {
  if (
    effect === 'flip-from-left' ||
    effect === 'flip-from-right' ||
    effect === 'flip-from-top' ||
    effect === 'flip-from-bottom'
  ) {
    const isHorizontal = effect === 'flip-from-left' || effect === 'flip-from-right';
    const outDeg =
      effect === 'flip-from-left' || effect === 'flip-from-bottom' ? '90deg' : '-90deg';
    const inDeg =
      effect === 'flip-from-left' || effect === 'flip-from-bottom' ? '-90deg' : '90deg';

    const makeRotateTransform = (deg: Animated.AnimatedInterpolation<string>) =>
      isHorizontal
        ? [{ perspective: 800 }, { rotateY: deg }]
        : [{ perspective: 800 }, { rotateX: deg }];

    if (hasOutgoing) {
      return {
        outgoingStyle: {
          opacity: progress.interpolate({
            inputRange: [0, 0.49, 0.5, 1],
            outputRange: [1, 1, 0, 0],
          }),
          transform: makeRotateTransform(
            progress.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: ['0deg', outDeg, outDeg],
            })
          ),
        },
        incomingStyle: {
          opacity: progress.interpolate({
            inputRange: [0, 0.49, 0.5, 1],
            outputRange: [0, 0, 1, 1],
          }),
          transform: makeRotateTransform(
            progress.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [inDeg, inDeg, '0deg'],
            })
          ),
        },
      };
    }

    return {
      incomingStyle: {
        opacity: progress,
        transform: makeRotateTransform(
          progress.interpolate({
            inputRange: [0, 1],
            outputRange: [inDeg, '0deg'],
          })
        ),
      },
    };
  }

  if (effect === 'curl-up') {
    const travel = Math.max(48, boxHeight * 0.45);
    return {
      outgoingStyle: hasOutgoing
        ? {
            opacity: progress.interpolate({
              inputRange: [0, 0.85, 1],
              outputRange: [1, 0.25, 0],
            }),
            transform: [
              { perspective: 800 },
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -travel],
                }),
              },
              {
                rotateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '35deg'],
                }),
              },
            ],
          }
        : undefined,
      incomingStyle: { opacity: progress },
    };
  }

  if (effect === 'curl-down') {
    const travel = Math.max(48, boxHeight * 0.45);
    return {
      outgoingStyle: hasOutgoing
        ? {
            opacity: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0],
            }),
          }
        : undefined,
      incomingStyle: {
        opacity: progress.interpolate({
          inputRange: [0, 0.25, 1],
          outputRange: [0, 0.85, 1],
        }),
        transform: [
          { perspective: 800 },
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [-travel, 0],
            }),
          },
          {
            rotateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ['-35deg', '0deg'],
            }),
          },
        ],
      },
    };
  }

  return {
    outgoingStyle: hasOutgoing
      ? {
          opacity: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 0],
          }),
        }
      : undefined,
    incomingStyle: { opacity: progress },
  };
}

function useSource(input: ImageNativeProps['source'], policy: string, revision: number) {
  const image = Array.isArray(input) ? input[0] : undefined;
  const ref = Array.isArray(input) ? undefined : input;
  const uri = image?.uri;
  const key = image?.cacheKey || uri;
  const headersJson = JSON.stringify(image?.headers);
  const [state, setState] = useState<{ result?: Resolved; error?: string }>({});
  useEffect(() => {
    let live = true;
    setState({});
    async function resolve() {
      if (ref) return { uri: await displayUri(ref) };
      if (!uri) return;
      if (uri.startsWith('sf:/')) {
        throw new Error('SF Symbols are only supported on iOS');
      }
      const hash = hashUri(image);
      if (hash) return { uri: hash };
      if (!SUPPORTED_URI_SCHEME.test(uri)) {
        throw new Error(`Unsupported image URI scheme: ${uri}`);
      }
      if (animated(image)) return { uri, headers: image.headers };
      const cached = await resolveCachedImage(image, policy);
      if (cached) return cached;
      if (
        policy !== 'none' &&
        (!image.headers || image.cacheKey) &&
        (/^https?:/.test(uri) || image.cacheKey)
      ) {
        await cacheImage(image, policy);
        const saved = await resolveCachedImage(image, policy);
        if (saved) return { uri: saved.uri };
      }
      return { uri: uri.startsWith('/') ? 'file://' + uri : uri, headers: image?.headers };
    }
    resolve().then(
      (result) => {
        if (live) setState({ result });
      },
      (err) => {
        if (live) setState({ error: err instanceof Error ? err.message : String(err) });
      }
    );
    return () => {
      live = false;
    };
  }, [
    uri,
    ref,
    key,
    headersJson,
    image?.width,
    image?.height,
    image?.isAnimated,
    policy,
    revision,
  ]);
  return state;
}

export default function ExpoImage(props: ImageNativeProps) {
  const {
    style,
    source,
    placeholder,
    contentFit,
    onLoad,
    onError,
    onProgress,
    onLoadEnd,
    onLoadStart,
    onDisplay,
  } = props;

  const flatStyle = StyleSheet.flatten(style) ?? {};
  const { tintColor: styleTintColor, ...viewStyle } = flatStyle;
  const effectiveTintColor =
    props.tintColor !== undefined
      ? (props.tintColor ?? undefined)
      : typeof styleTintColor === 'string'
        ? styleTintColor
        : undefined;

  const sourceRef = useRef(source);
  sourceRef.current = source;

  const [revision, reload] = useState(0);
  const [lockState, setLockState] = useState<{
    locked: boolean;
    source?: ImageNativeProps['source'];
  }>({ locked: false });
  const current = lockState.locked ? lockState.source : source;
  const hasSource = Array.isArray(current) ? current.length > 0 : Boolean(current);

  const [box, setBox] = useState({ width: 0, height: 0 });
  const [layers, setLayers] = useState<RenderLayer[]>([]);
  const [placeholderSize, setPlaceholderSize] = useState<{
    url: string;
    width: number;
    height: number;
  }>();
  const [paused, pause] = useState(props.autoplay === false);

  const nextLayerIdRef = useRef(1);
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const rafRef = useRef<number | null>(null);
  const startedAnimLayerIdRef = useRef<number | null>(null);
  const topLayerIdRef = useRef<number | null>(null);

  const stopActiveAnimation = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    activeAnimRef.current?.stop();
    activeAnimRef.current = null;
  };

  const currentRecyclingKey = props.recyclingKey ?? null;
  const [lastRecyclingKey, setLastRecyclingKey] = useState<string | null>(currentRecyclingKey);
  if (lastRecyclingKey !== currentRecyclingKey) {
    setLastRecyclingKey(currentRecyclingKey);
    stopActiveAnimation();
    startedAnimLayerIdRef.current = null;
    if (layers.length > 0) setLayers([]);
  }
  if (!hasSource && layers.length > 0) {
    stopActiveAnimation();
    startedAnimLayerIdRef.current = null;
    setLayers([]);
  }

  const bw = typeof viewStyle.borderWidth === 'number' ? viewStyle.borderWidth : 0;
  const bl = typeof viewStyle.borderLeftWidth === 'number' ? viewStyle.borderLeftWidth : bw;
  const br = typeof viewStyle.borderRightWidth === 'number' ? viewStyle.borderRightWidth : bw;
  const bt = typeof viewStyle.borderTopWidth === 'number' ? viewStyle.borderTopWidth : bw;
  const bb = typeof viewStyle.borderBottomWidth === 'number' ? viewStyle.borderBottomWidth : bw;
  const innerBox = {
    width: Math.max(0, box.width - bl - br),
    height: Math.max(0, box.height - bt - bb),
  };

  const original = Array.isArray(current)
    ? selectSource(current, innerBox, PixelRatio.get())
    : undefined;
  const chosen = Array.isArray(current) ? (original ? [original] : []) : current;
  const selectedPlaceholder = Array.isArray(placeholder)
    ? selectSource(placeholder, innerBox, PixelRatio.get())
    : undefined;
  const chosenPlaceholder = Array.isArray(placeholder)
    ? selectedPlaceholder
      ? [selectedPlaceholder]
      : []
    : placeholder;

  const resolution = useSource(chosen, props.cachePolicy ?? 'disk', revision);
  const { result, error } = resolution;
  const preview = useSource(chosenPlaceholder, 'none', revision);
  const url = original?.uri ?? result?.uri ?? '';
  const isAnimated = animated(original);

  const placeholderFrame =
    placeholderSize && placeholderSize.url === preview.result?.uri
      ? imageFrame(innerBox, placeholderSize, props.placeholderContentFit ?? 'scale-down')
      : undefined;

  const transitionDuration =
    props.transition && props.transition.effect !== null
      ? Math.max(0, props.transition.duration ?? 0)
      : 0;

  useEffect(() => {
    return () => {
      stopActiveAnimation();
    };
  }, []);

  useEffect(() => {
    pause(props.autoplay === false);
  }, [url, props.autoplay]);

  useEffect(() => {
    if (!result || !url) return;
    setLayers((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.url === url && top.result.uri === result.uri) {
        return prev;
      }
      const base = [...prev].reverse().find((l) => Boolean(l.loaded));
      const newLayer: RenderLayer = {
        id: nextLayerIdRef.current++,
        url,
        result,
        isAnimated,
        anim: new Animated.Value(0),
      };
      return base ? [base, newLayer] : [newLayer];
    });
  }, [result, url, isAnimated, currentRecyclingKey, revision]);

  useEffect(() => {
    const top = layers[layers.length - 1];
    if (
      !top?.loaded ||
      !top.transition ||
      top.transitionStarted ||
      startedAnimLayerIdRef.current === top.id
    ) {
      return;
    }
    startedAnimLayerIdRef.current = top.id;
    const { duration, timing } = top.transition;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const anim = Animated.timing(top.anim, {
        toValue: 1,
        duration,
        easing: resolveEasing(timing),
        useNativeDriver: true,
      });
      activeAnimRef.current = anim;
      anim.start(({ finished }) => {
        if (activeAnimRef.current === anim) {
          activeAnimRef.current = null;
        }
        if (finished) {
          setLayers((prev) => {
            const cur = prev[prev.length - 1];
            if (!cur || cur.id !== top.id) return prev;
            return [{ ...cur, transition: undefined, transitionStarted: true }];
          });
        }
      });
    });
  }, [layers]);

  // RNOH can send another completion when the decoded dimensions change the
  // image frame. A request ends once, even if the same node is laid out again.
  // A new resolution (including a reload of the same URI) gets a fresh cycle.
  const cycle = useRef<{
    resolution: typeof resolution;
    recyclingKey: string | null;
    started: boolean;
    finished: boolean;
  } | null>(null);
  useLayoutEffect(() => {
    cycle.current = {
      resolution,
      recyclingKey: currentRecyclingKey,
      started: false,
      finished: false,
    };
    return () => {
      cycle.current = null;
    };
  }, [resolution, currentRecyclingKey]);

  function beginLoad() {
    const active = cycle.current;
    if (
      !active ||
      active.resolution !== resolution ||
      active.recyclingKey !== currentRecyclingKey ||
      active.finished
    )
      return;
    if (!active.started) {
      active.started = true;
      onLoadStart?.();
    }
    return active;
  }
  function failLoad(message: string, failedLayerId?: number) {
    if (failedLayerId !== undefined) {
      setLayers((prev) => prev.filter((l) => l.id !== failedLayerId || Boolean(l.loaded)));
      if (topLayerIdRef.current !== null && topLayerIdRef.current !== failedLayerId) return;
    }
    const active = beginLoad();
    if (!active) return;
    active.finished = true;
    onError?.({ error: message });
    onLoadEnd?.();
  }
  useEffect(() => {
    if (error) failLoad(error);
    else if (isAnimated && result) beginLoad();
  }, [resolution, isAnimated, currentRecyclingKey]);

  const didLoad = (layerId: number, loadedInfo: Loaded) => {
    if (topLayerIdRef.current !== null && topLayerIdRef.current !== layerId) return;
    const { width, height, isAnimated: animatedFlag = false, mediaType } = loadedInfo;
    const active = beginLoad();
    if (!active) return;
    active.finished = true;

    const resolvedMediaType =
      mediaType ??
      inferMediaType(original?.uri ?? result?.uri) ??
      (!Array.isArray(current) && current ? 'image/png' : null);

    onLoad?.({
      cacheType: result?.cacheType ?? 'none',
      source: {
        url,
        width,
        height,
        isAnimated: animatedFlag,
        mediaType: resolvedMediaType,
      },
    });
    onDisplay?.();
    onLoadEnd?.();

    stopActiveAnimation();
    startedAnimLayerIdRef.current = null;

    setLayers((prev) => {
      const target = prev.find((l) => l.id === layerId);
      if (!target) return prev;
      const outgoing = prev.find((l) => l.id !== layerId && Boolean(l.loaded));
      if (transitionDuration <= 0) {
        target.anim.setValue(1);
        return [{ ...target, loaded: loadedInfo, transition: undefined, transitionStarted: true }];
      }
      target.anim.setValue(0);
      const transitionStyles = buildTransitionStyles(
        target.anim,
        props.transition?.effect ?? 'cross-dissolve',
        Boolean(outgoing),
        innerBox.height
      );
      const updatedTarget: RenderLayer = {
        ...target,
        loaded: loadedInfo,
        transition: {
          duration: transitionDuration,
          timing: props.transition?.timing,
          styles: transitionStyles,
        },
        transitionStarted: false,
      };
      return outgoing ? [{ ...outgoing, transition: undefined }, updatedTarget] : [updatedTarget];
    });
  };

  useImperativeHandle(
    props.nativeViewRef,
    () =>
      ({
        async lockResourceAsync() {
          setLockState({ locked: true, source: sourceRef.current });
        },
        async unlockResourceAsync() {
          setLockState({ locked: false });
        },
        async reloadAsync() {
          stopActiveAnimation();
          startedAnimLayerIdRef.current = null;
          setLockState((prev) =>
            prev.locked ? { locked: true, source: sourceRef.current } : prev
          );
          setLayers([]);
          reload((v) => v + 1);
        },
        async startAnimating() {
          pause(false);
        },
        async stopAnimating() {
          pause(true);
        },
      }) as unknown as NonNullable<NonNullable<ImageNativeProps['nativeViewRef']>['current']>,
    []
  );

  const topLayer = layers[layers.length - 1];
  topLayerIdRef.current = topLayer?.id ?? null;
  const activeTransitionStyles = topLayer?.loaded ? topLayer.transition?.styles : undefined;
  const showPlaceholder =
    Boolean(preview.result) &&
    !layers.some((l) => l.loaded && !l.transition) &&
    !(layers.length > 1 && Boolean(layers[0]?.loaded));

  return (
    <View
      ref={props.containerViewRef}
      style={[viewStyle, { overflow: 'hidden' }]}
      testID={props.testID}
      accessible={props.accessible}
      accessibilityLabel={props.accessibilityLabel ?? props.alt}
      focusable={props.focusable}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setBox((old) => (old.width === width && old.height === height ? old : { width, height }));
        props.onLayout?.(e);
      }}>
      {showPlaceholder && preview.result && (
        <Image
          style={placeholderFrame ?? StyleSheet.absoluteFill}
          source={preview.result}
          resizeMode={
            placeholderFrame ? 'stretch' : mode(props.placeholderContentFit ?? 'scale-down')
          }
          onLoad={(e) => {
            const src = e.nativeEvent.source;
            if (src?.width > 0 && src?.height > 0 && preview.result) {
              setPlaceholderSize({
                url: preview.result.uri,
                width: src.width,
                height: src.height,
              });
            }
          }}
        />
      )}
      {layers.map((layer) => {
        const isOutgoing = layers.length > 1 && layer.id !== topLayer?.id;
        const layerFrame = layer.loaded
          ? imageFrame(innerBox, layer.loaded, contentFit, props.contentPosition)
          : undefined;
        const layerAnimatedStyle: Animated.WithAnimatedObject<ViewStyle> =
          isOutgoing && activeTransitionStyles?.outgoingStyle
            ? activeTransitionStyles.outgoingStyle
            : !isOutgoing && activeTransitionStyles
              ? activeTransitionStyles.incomingStyle
              : { opacity: layer.anim };

        return (
          <Animated.View key={layer.id} style={[StyleSheet.absoluteFill, layerAnimatedStyle]}>
            {layer.isAnimated ? (
              <Animation
                uri={layer.result.uri}
                headers={layer.result.headers}
                paused={paused}
                style={layerFrame ?? StyleSheet.absoluteFill}
                onAnimationLoad={(e) => didLoad(layer.id, e.nativeEvent)}
                onAnimationError={(e) => failLoad(e.nativeEvent, layer.id)}
              />
            ) : (
              <Image
                style={layerFrame ?? StyleSheet.absoluteFill}
                source={layer.result as ImageSourcePropType}
                resizeMode={layerFrame ? 'stretch' : mode(contentFit)}
                blurRadius={props.blurRadius}
                tintColor={effectiveTintColor}
                onLoadStart={() => {
                  if (topLayerIdRef.current === layer.id) {
                    beginLoad();
                  }
                }}
                onError={(e) => failLoad(e.nativeEvent.error, layer.id)}
                onProgress={(e) => {
                  if (topLayerIdRef.current === layer.id && beginLoad()) {
                    onProgress?.({ loaded: e.nativeEvent.loaded, total: e.nativeEvent.total });
                  }
                }}
                onLoad={(e) => didLoad(layer.id, e.nativeEvent.source)}
              />
            )}
          </Animated.View>
        );
      })}
    </View>
  );
}
