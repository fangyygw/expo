import { useState, useEffect, useImperativeHandle } from 'react';
import { Image, View, StyleSheet, type ImageSourcePropType } from 'react-native';
import type { ImageNativeProps, ImageSource } from './Image.types';
import ImageModule, { displayUri } from './ImageModule.harmony';

type Resolved = { uri: string; headers?: Record<string, string>; disk?: boolean };
function useSource(input: ImageNativeProps['source'], cache: boolean, revision: number) {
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
      if (cache && key && !image?.headers && /^https?:/.test(uri)) {
        const file = await ImageModule.getCachePathAsync(key);
        if (file) return { uri: 'file://' + file, disk: true };
      }
      return { uri, headers: image?.headers };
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
  }, [uri, ref, key, JSON.stringify(image?.headers), cache, revision]);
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
  const { result, error } = useSource(current, props.cachePolicy !== 'none', revision);
  const preview = useSource(placeholder, false, revision);
  const [shown, setShown] = useState<string>();
  const original = (Array.isArray(current) ? current[0] : undefined) as ImageSource | undefined;
  const url = original?.uri ?? result?.uri ?? '';
  useEffect(() => {
    if (error) {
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
          setShown(undefined);
          reload((v) => v + 1);
        },
        async startAnimating() {
          reload((v) => v + 1);
        },
        async stopAnimating() {
          throw new Error('RNOH Image cannot pause animated sources');
        },
      }) as unknown as NonNullable<NonNullable<ImageNativeProps['nativeViewRef']>['current']>,
    [source]
  );
  const resizeMode =
    contentFit === 'fill'
      ? 'stretch'
      : contentFit === 'none'
        ? 'center'
        : contentFit === 'scale-down'
          ? 'contain'
          : (contentFit ?? 'cover');
  return (
    <View
      ref={props.containerViewRef}
      style={[style, { overflow: 'hidden' }]}
      testID={props.testID}
      accessible={props.accessible}
      accessibilityLabel={props.accessibilityLabel ?? props.alt}
      onLayout={props.onLayout}>
      {preview.result && shown !== url && (
        <Image style={StyleSheet.absoluteFill} source={preview.result} resizeMode="contain" />
      )}
      {result && (
        <Image
          key={revision + ':' + result.uri}
          style={StyleSheet.absoluteFill}
          source={result as ImageSourcePropType}
          resizeMode={resizeMode}
          blurRadius={props.blurRadius}
          tintColor={props.tintColor ?? undefined}
          fadeDuration={props.transition?.duration}
          onLoadStart={() => onLoadStart?.()}
          onLoadEnd={() => onLoadEnd?.()}
          onError={(e) => onError?.({ error: e.nativeEvent.error })}
          onProgress={(e) =>
            onProgress?.({ loaded: e.nativeEvent.loaded, total: e.nativeEvent.total })
          }
          onLoad={(e) => {
            const { width, height } = e.nativeEvent.source;
            setShown(url);
            onLoad?.({
              cacheType: result.disk ? 'disk' : 'none',
              source: { url, width, height, mediaType: 'image' },
            });
            onDisplay?.();
          }}
        />
      )}
    </View>
  );
}
