"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHarmonySplashConfig = getHarmonySplashConfig;
function getHarmonySplashConfig({ harmony = {}, ...rest }) {
    const { dark, ...root } = {
        ...rest,
        ...harmony,
        dark: { ...rest.dark, ...harmony.dark },
    };
    return {
        backgroundColor: root.backgroundColor ?? '#ffffff',
        image: root.image,
        imageWidth: root.imageWidth ?? 100,
        resizeMode: root.resizeMode ?? 'contain',
        dark: {
            backgroundColor: dark.backgroundColor,
            image: dark.image,
        },
    };
}
