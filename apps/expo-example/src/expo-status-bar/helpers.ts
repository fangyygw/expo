import { StatusBar, type StatusBarStyle } from 'expo-status-bar';
import { Appearance, StatusBar as RNStatusBar } from 'react-native';

export type RNStatusBarStackEntry = {
  barStyle?: { value?: string; animated?: boolean } | null;
  hidden?: { value?: boolean; animated?: boolean; transition?: string } | null;
};

type RNStatusBarInternal = {
  _defaultProps: {
    barStyle: { value: string };
    hidden: { value: boolean };
    backgroundColor?: { value: unknown };
  };
  _propsStack: RNStatusBarStackEntry[];
  setBarStyle: (style: 'default' | 'light-content' | 'dark-content', animated?: boolean) => void;
  setHidden: (hidden: boolean, animation?: 'none' | 'fade' | 'slide') => void;
  currentHeight?: number;
};

export function getRNStatusBarInternal(): RNStatusBarInternal {
  return RNStatusBar as unknown as RNStatusBarInternal;
}

export function readRNBarStyle(): string {
  return getRNStatusBarInternal()._defaultProps.barStyle.value;
}

export function readRNHidden(): boolean {
  return getRNStatusBarInternal()._defaultProps.hidden.value;
}

export function readRNStackLength(): number {
  return getRNStatusBarInternal()._propsStack.length;
}

export function readRNTopStackEntry(): RNStatusBarStackEntry | undefined {
  const stack = getRNStatusBarInternal()._propsStack;
  return stack.length > 0 ? stack[stack.length - 1] : undefined;
}

export function expectedBarStyleFor(style: StatusBarStyle): 'light-content' | 'dark-content' {
  const scheme = Appearance.getColorScheme() ?? 'light';
  if (style === 'light') return 'light-content';
  if (style === 'dark') return 'dark-content';
  if (style === 'inverted') {
    return scheme === 'light' ? 'light-content' : 'dark-content';
  }
  return scheme === 'light' ? 'dark-content' : 'light-content';
}

export function restoreDefaultStatusBar(): void {
  StatusBar.setHidden(false);
  StatusBar.setStyle('auto');
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
