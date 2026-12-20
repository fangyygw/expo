import { requireNativeViewManager } from 'expo-modules-core';
import { useState, useEffect, useImperativeHandle, useRef } from 'react';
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

type LoadedSnapshot = Loaded & {
  url: string;
  result: Resolved;
  isAnimated: boolean;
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
  const [loaded, setLoaded] = useState<LoadedSnapshot>();
  const [fadingPrev, setFadingPrev] = useState<LoadedSnapshot>();
  const [transitioning, setTransitioning] = useState(false);
  const [placeholderSize, setPlaceholderSize] = useState<{
    url: string;
    width: number;
    height: number;
  }>();
  const [paused, pause] = useState(props.autoplay === false);

  const currentRecyclingKey = props.recyclingKey ?? null;
  const [lastRecyclingKey, setLastRecyclingKey] = useState<string | null>(currentRecyclingKey);
  if (lastRecyclingKey !== currentRecyclingKey) {
    setLastRecyclingKey(currentRecyclingKey);
    if (loaded !== undefined) setLoaded(undefined);
    if (fadingPrev !== undefined) setFadingPrev(undefined);
    if (transitioning) setTransitioning(false);
  }
  if (!hasSource && (loaded !== undefined || fadingPrev !== undefined || transitioning)) {
    if (loaded !== undefined) setLoaded(undefined);
    if (fadingPrev !== undefined) setFadingPrev(undefined);
    if (transitioning) setTransitioning(false);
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

  const { result, error } = useSource(chosen, props.cachePolicy ?? 'disk', revision);
  const preview = useSource(chosenPlaceholder, 'none', revision);
  const url = original?.uri ?? result?.uri ?? '';
  const shown = Boolean(url) && loaded?.url === url;
  const isAnimated = animated(original);
  const frame =
    loaded && shown
      ? imageFrame(innerBox, loaded, contentFit, props.contentPosition)
      : undefined;

  const underlying = !shown && hasSource ? loaded : fadingPrev;
  const underlyingFrame = underlying
    ? imageFrame(innerBox, underlying, contentFit, props.contentPosition)
    : undefined;

  const placeholderFrame =
    placeholderSize && placeholderSize.url === preview.result?.uri
      ? imageFrame(innerBox, placeholderSize, props.placeholderContentFit ?? 'scale-down')
      : undefined;

  const transitionDuration =
    props.transition && props.transition.effect !== null
      ? Math.max(0, props.transition.duration ?? 0)
      : 0;
  const transitionAnim = useRef(new Animated.Value(1)).current;
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    return () => {
      activeAnimRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    pause(props.autoplay === false);
  }, [url, props.autoplay]);

  useEffect(() => {
    if (isAnimated && result) onLoadStart?.();
  }, [result, isAnimated]);

  const didLoad = ({ width, height, isAnimated: animatedFlag = false, mediaType }: Loaded) => {
    const previousSnapshot = loaded && loaded.url !== url ? loaded : undefined;
    const nextSnapshot: LoadedSnapshot = {
      url,
      width,
      height,
      isAnimated: animatedFlag,
      mediaType,
      result: result ?? { uri: url },
    };
    setLoaded(nextSnapshot);

    const resolvedMediaType =
      mediaType ?? inferMediaType(original?.uri ?? result?.uri) ?? (!Array.isArray(current) && current ? 'image/png' : null);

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

    activeAnimRef.current?.stop();
    if (transitionDuration > 0) {
      if (previousSnapshot) {
        setFadingPrev(previousSnapshot);
      }
      setTransitioning(true);
      transitionAnim.setValue(0);
      const anim = Animated.timing(transitionAnim, {
        toValue: 1,
        duration: transitionDuration,
        easing: resolveEasing(props.transition?.timing),
        useNativeDriver: true,
      });
      activeAnimRef.current = anim;
      anim.start(({ finished }) => {
        if (finished) {
          setFadingPrev(undefined);
          setTransitioning(false);
        }
      });
    } else {
      transitionAnim.setValue(1);
      setFadingPrev(undefined);
      setTransitioning(false);
    }
  };

  useEffect(() => {
    if (error) {
      onLoadStart?.();
      onError?.({ error });
      onLoadEnd?.();
    }
  }, [error]);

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
          setLockState((prev) =>
            prev.locked ? { locked: true, source: sourceRef.current } : prev
          );
          setLoaded(undefined);
          setFadingPrev(undefined);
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

  const effect = props.transition?.effect;
  let animatedForegroundStyle: Animated.WithAnimatedObject<ViewStyle> = {
    opacity: shown ? transitionAnim : underlying ? 0 : 1,
  };
  if (transitionDuration > 0 && shown) {
    if (effect === 'flip-from-left' || effect === 'flip-from-right') {
      const startDeg = effect === 'flip-from-left' ? '-90deg' : '90deg';
      animatedForegroundStyle = {
        opacity: transitionAnim,
        transform: [
          { perspective: 800 },
          {
            rotateY: transitionAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [startDeg, '0deg'],
            }),
          },
        ],
      };
    } else if (effect === 'flip-from-top' || effect === 'flip-from-bottom') {
      const startDeg = effect === 'flip-from-top' ? '90deg' : '-90deg';
      animatedForegroundStyle = {
        opacity: transitionAnim,
        transform: [
          { perspective: 800 },
          {
            rotateX: transitionAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [startDeg, '0deg'],
            }),
          },
        ],
      };
    }
  }

  const instanceKeyPrefix = `${currentRecyclingKey ?? ''}:${revision}:`;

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
      {preview.result && (!shown || transitioning) && !underlying && (
        <Image
          style={placeholderFrame ?? StyleSheet.absoluteFill}
          source={preview.result}
          resizeMode={placeholderFrame ? 'stretch' : mode(props.placeholderContentFit ?? 'scale-down')}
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
      {underlying && !underlying.isAnimated && (
        <Image
          style={underlyingFrame ?? StyleSheet.absoluteFill}
          source={underlying.result as ImageSourcePropType}
          resizeMode={underlyingFrame ? 'stretch' : mode(contentFit)}
          blurRadius={props.blurRadius}
          tintColor={effectiveTintColor}
        />
      )}
      {result && isAnimated && (
        <Animated.View style={[StyleSheet.absoluteFill, animatedForegroundStyle]}>
          <Animation
            key={instanceKeyPrefix + url}
            uri={result.uri}
            headers={result.headers}
            paused={paused}
            style={frame ?? StyleSheet.absoluteFill}
            onAnimationLoad={(e) => {
              didLoad(e.nativeEvent);
              onLoadEnd?.();
            }}
            onAnimationError={(e) => {
              onError?.({ error: e.nativeEvent });
              onLoadEnd?.();
            }}
          />
        </Animated.View>
      )}
      {result && !isAnimated && (
        <Animated.View style={[StyleSheet.absoluteFill, animatedForegroundStyle]}>
          <Image
            key={instanceKeyPrefix + result.uri}
            style={frame ?? StyleSheet.absoluteFill}
            source={result as ImageSourcePropType}
            resizeMode={frame ? 'stretch' : mode(contentFit)}
            blurRadius={props.blurRadius}
            tintColor={effectiveTintColor}
            onLoadStart={() => onLoadStart?.()}
            onLoadEnd={() => onLoadEnd?.()}
            onError={(e) => onError?.({ error: e.nativeEvent.error })}
            onProgress={(e) =>
              onProgress?.({ loaded: e.nativeEvent.loaded, total: e.nativeEvent.total })
            }
            onLoad={(e) => didLoad(e.nativeEvent.source)}
          />
        </Animated.View>
      )}
    </View>
  );
}
