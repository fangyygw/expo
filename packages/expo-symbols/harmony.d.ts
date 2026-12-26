import type { SymbolViewProps } from 'expo-symbols';
import type { JSX } from 'react';
type HarmonyName = Exclude<SymbolViewProps['name'], string> & { harmony: string };
declare module 'expo-symbols' {
  export type HarmonySymbolName = Exclude<SymbolViewProps['name'], string> & { harmony?: string };
  export function SymbolView(
    props: Omit<SymbolViewProps, 'name'> & { name: HarmonyName }
  ): JSX.Element;
}
