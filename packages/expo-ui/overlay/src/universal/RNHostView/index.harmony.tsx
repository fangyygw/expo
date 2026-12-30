import { RNHostView as ArkRNHostView } from '../../ark-ui';
import { defineArkComposite } from '../../ark-ui/runtime';
import { resolveMatchContents } from '../../utils/matchContents';
import { transformUniversalModifiers } from '../HarmonyControls';
import type { RNHostViewProps } from './types';

export const RNHostView = defineArkComposite<RNHostViewProps>('Universal.RNHostView', (props) => {
  if (props.hidden) return null;
  const { vertical, horizontal } = resolveMatchContents(props.matchContents ?? false);
  const mods = transformUniversalModifiers(undefined, props, props.modifiers);

  return (
    <ArkRNHostView
      matchContents={{ horizontal, vertical }}
      style={props.style}
      onLayout={props.onLayout}
      modifiers={mods}>
      {props.children}
    </ArkRNHostView>
  );
});

export * from './types';
