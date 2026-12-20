import { HarmonySplashConfig, Props } from './types';

export function getHarmonySplashConfig({ harmony = {}, ...rest }: Props): HarmonySplashConfig {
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
