import AssetSourceResolver from 'react-native/Libraries/Image/AssetSourceResolver';
import resolveAssetSource from 'react-native/Libraries/Image/resolveAssetSource';

if (typeof (AssetSourceResolver as { pickScale?: unknown }).pickScale !== 'function') {
  const resolverPickScale = (
    resolveAssetSource as unknown as {
      pickScale?: (scales: number[], deviceScale?: number) => number;
    }
  )?.pickScale;
  (
    AssetSourceResolver as {
      pickScale: (scales: number[], deviceScale?: number) => number;
    }
  ).pickScale =
    typeof resolverPickScale === 'function'
      ? resolverPickScale
      : (scales: number[], deviceScale: number = 1) => {
          for (const scale of scales) {
            if (scale >= deviceScale) {
              return scale;
            }
          }
          return scales[scales.length - 1] || 1;
        };
}

export default AssetSourceResolver;
export * from 'react-native/Libraries/Image/AssetSourceResolver';
