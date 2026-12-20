import { type ConfigPlugin } from 'expo/config-plugins';
import type { Props } from './withStatusBar';
export declare const HARMONY_ENTRY_ABILITY_PATH = "entry/src/main/ets/EntryAbility.ets";
export declare const HARMONY_BAR_STYLE_COLOR_MAP: Record<NonNullable<Props['style']>, string>;
export declare function setHarmonyStatusBarEntryAbility(contents: string, props: Props): string;
export declare const withHarmonyStatusBar: ConfigPlugin<Props>;
