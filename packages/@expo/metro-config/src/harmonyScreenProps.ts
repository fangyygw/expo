// Metro caches relative imports by directory. Screen and ScreenStackHeaderConfig
// both import ../utils, so provide both of the exports needed in that directory.
export const isHeaderBarButtonsAvailableForCurrentPlatform = false;

export function parseBooleanToOptionalBooleanNativeProp(value?: boolean): boolean | undefined {
  return value;
}
