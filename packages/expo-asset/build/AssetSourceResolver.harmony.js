import AssetSourceResolver from 'react-native/Libraries/Image/AssetSourceResolver';
import resolveAssetSource from 'react-native/Libraries/Image/resolveAssetSource';
if (typeof AssetSourceResolver.pickScale !== 'function') {
    const resolverPickScale = resolveAssetSource?.pickScale;
    AssetSourceResolver.pickScale =
        typeof resolverPickScale === 'function'
            ? resolverPickScale
            : (scales, deviceScale = 1) => {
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
//# sourceMappingURL=AssetSourceResolver.harmony.js.map