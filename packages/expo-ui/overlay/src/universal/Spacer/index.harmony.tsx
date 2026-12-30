import { Blank as ArkBlank, Column as ArkColumn } from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { defineArkComposite } from '../../ark-ui/runtime';
import { transformUniversalModifiers } from '../HarmonyControls';
import type { SpacerProps } from './types';

export const Spacer = defineArkComposite<SpacerProps>('Universal.Spacer', (props) => {
  if (props.hidden) return null;
  const mods = transformUniversalModifiers(props.style, props, props.modifiers);
  if (props.flexible) {
    return <ArkBlank min={props.size} modifiers={mods} />;
  }
  const sizeVal = typeof props.size === 'number' ? props.size : 0;
  return (
    <ArkColumn
      modifiers={[ArkModifiers.size({ width: sizeVal, height: sizeVal }), ...mods]}
    />
  );
});

export * from './types';
