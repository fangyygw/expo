import { requireNativeViewManager } from 'expo-modules-core';
import { useState, useEffect, useImperativeHandle } from 'react';
import { Image, View, PixelRatio, StyleSheet, type ImageSourcePropType } from 'react-native';
import type { ImageNativeProps, ImageSource } from './Image.types';
import { cacheImage, displayUri, hashUri, resolveCachedImage } from './ImageModule.harmony';
import { selectSource, imageFrame } from './utils/harmonyLayout';

type Loaded = { width: number; height: number; isAnimated?: boolean };
const Animation = requireNativeViewManager<{
  style: import('react-native').StyleProp<import('react-native').ViewStyle>;
  uri: string;
  headers?: Record<string, string>;
  paused: boolean;
  onAnimationLoad: (event: { nativeEvent: Loaded }) => void;
  onAnimationError: (event: { nativeEvent: string }) => void;
}>('ExpoImage', 'Animation');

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

type Resolved = { uri: string; headers?: Record<string, string>; cacheType?: 'memory' | 'disk' };
function useSource(input: ImageNativeProps['source'], policy: string, revision: number) {
  const image = Array.isArray(input) ? input[0] : undefined;
  const ref = Array.isArray(input) ? undefined : input;
  const uri = image?.uri;
  const key = image?.cacheKey || uri;
  const [state, setState] = useState<{ result?: Resolved; error?: string }>({});
  useEffect(() => {
    let live = true;
    setState({});
    async function resolve() {
      if (ref) return { uri: await displayUri(ref) };
      if (!uri) return;
      const hash = hashUri(image);
      if (hash) return { uri: hash };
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
        if (live) setState({ error: String(err) });
      }
    );
    return () => {
      live = false;
    };
  }, [
    uri,
    ref,
    key,
    JSON.stringify(image?.headers),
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
  const [revision, reload] = useState(0);
  const [locked, lock] = useState<ImageNativeProps['source']>();
  const current = locked ?? source;
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [loaded, setLoaded] = useState<Loaded & { url: string }>();
  const [paused, pause] = useState(props.autoplay === false);
  const original = Array.isArray(current)
    ? selectSource(current, box, PixelRatio.get())
    : undefined;
  const chosen = Array.isArray(current) ? (original ? [original] : []) : current;
  const { result, error } = useSource(chosen, props.cachePolicy ?? 'disk', revision);
  const preview = useSource(placeholder, 'none', revision);
  const url = original?.uri ?? result?.uri ?? '';
  const shown = loaded?.url === url;
  const isAnimated = animated(original);
  const frame =
    loaded && shown ? imageFrame(box, loaded, contentFit, props.contentPosition) : undefined;
  useEffect(() => {
    pause(props.autoplay === false);
  }, [url, props.autoplay]);
  useEffect(() => {
    if (isAnimated && result) onLoadStart?.();
  }, [result, isAnimated]);
  const didLoad = ({ width, height, isAnimated = false }: Loaded) => {
    setLoaded({ url, width, height, isAnimated });
    onLoad?.({
      cacheType: result?.cacheType ?? 'none',
      source: { url, width, height, isAnimated, mediaType: 'image' },
    });
    onDisplay?.();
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
          lock(source);
        },
        async unlockResourceAsync() {
          lock(undefined);
        },
        async reloadAsync() {
          setLoaded(undefined);
          reload((v) => v + 1);
        },
        async startAnimating() {
          pause(false);
        },
        async stopAnimating() {
          pause(true);
        },
      }) as unknown as NonNullable<NonNullable<ImageNativeProps['nativeViewRef']>['current']>,
    [source]
  );
  return (
    <View
      ref={props.containerViewRef}
      style={[style, { overflow: 'hidden' }]}
      testID={props.testID}
      accessible={props.accessible}
      accessibilityLabel={props.accessibilityLabel ?? props.alt}
      focusable={props.focusable}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setBox((old) => (old.width === width && old.height === height ? old : { width, height }));
        props.onLayout?.(e);
      }}>
      {preview.result && !shown && (
        <Image
          style={StyleSheet.absoluteFill}
          source={preview.result}
          resizeMode={mode(props.placeholderContentFit ?? 'scale-down')}
        />
      )}
      {result && isAnimated && (
        <Animation
          key={revision + ':' + url}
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
      )}
      {result && !isAnimated && (
        <Image
          key={revision + ':' + result.uri}
          style={frame ?? StyleSheet.absoluteFill}
          source={result as ImageSourcePropType}
          resizeMode={frame ? 'stretch' : mode(contentFit)}
          blurRadius={props.blurRadius}
          tintColor={props.tintColor ?? undefined}
          fadeDuration={props.transition?.duration}
          onLoadStart={() => onLoadStart?.()}
          onLoadEnd={() => onLoadEnd?.()}
          onError={(e) => onError?.({ error: e.nativeEvent.error })}
          onProgress={(e) =>
            onProgress?.({ loaded: e.nativeEvent.loaded, total: e.nativeEvent.total })
          }
          onLoad={(e) => didLoad(e.nativeEvent.source)}
        />
      )}
    </View>
  );
}
