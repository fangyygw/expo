import { forwardRef, useImperativeHandle, useRef } from 'react';
import * as Harmony from '../HarmonyMaps';
import type { GoogleMapsViewProps, GoogleMapsViewType } from './GoogleMaps.types';

export const GoogleMapsView = forwardRef<GoogleMapsViewType, GoogleMapsViewProps>(
  ({ properties, colorScheme, ...props }, ref) => {
    const map = useRef<Harmony.MapView>(null);
    useImperativeHandle(ref, () => ({
      setCameraPosition(config = {}) {
        map.current?.setCameraPosition({ camera: config, animated: !!config.duration });
      },
      async selectMarker(id, options) {
        await map.current?.selectMarker(id, options);
      },
    }));
    const type = properties?.mapType;
    return (
      <Harmony.View
        {...props}
        ref={map}
        properties={properties}
        mapType={type === 'NORMAL' ? 'STANDARD' : (type as Harmony.MapType)}
        colorScheme={colorScheme as Harmony.MapColorScheme}
      />
    );
  }
);
