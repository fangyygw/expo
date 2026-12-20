import { ConfigPlugin } from 'expo/config-plugins';
import type { WidgetConfig } from '../types/WidgetConfig.type';
import type { WidgetFamily } from '../types/WidgetFamily.type';
export type HarmonyFormEntry = {
    name: string;
    displayName: string;
    description: string;
    src: string;
    uiSyntax: string;
    window: {
        designWidth: number;
        autoDesignWidth: boolean;
    };
    colorMode: string;
    isDynamic: boolean;
    isDefault: boolean;
    updateEnabled: boolean;
    updateDuration: number;
    defaultDimension: string;
    supportDimensions: string[];
};
export declare function mapFamiliesToHarmonyDimensions(families?: WidgetFamily[]): {
    supportDimensions: string[];
    defaultDimension: string;
};
export declare function buildHarmonyFormsConfig(widgets: WidgetConfig[]): {
    forms: HarmonyFormEntry[];
};
declare const withHarmonyWidgets: ConfigPlugin<{
    widgets: WidgetConfig[];
}>;
export default withHarmonyWidgets;
