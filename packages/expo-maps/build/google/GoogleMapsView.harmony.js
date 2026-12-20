import { jsx as _jsx } from "react/jsx-runtime";
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as Harmony from '../HarmonyMaps';
let warnedUnsupportedProps = false;
export const GoogleMapsView = forwardRef(({ properties, colorScheme, mapOptions, uiSettings, ...props }, ref) => {
    const map = useRef(null);
    useEffect(() => {
        if (__DEV__ && !warnedUnsupportedProps) {
            const unsupported = [];
            if (mapOptions?.mapId)
                unsupported.push('mapOptions.mapId');
            if (uiSettings?.mapToolbarEnabled !== undefined) {
                unsupported.push('uiSettings.mapToolbarEnabled');
            }
            if (unsupported.length > 0) {
                warnedUnsupportedProps = true;
                console.warn(`[expo-maps] GoogleMaps.View on HarmonyOS ignores unsupported Google-specific props: ${unsupported.join(', ')}`);
            }
        }
    }, [mapOptions?.mapId, uiSettings?.mapToolbarEnabled]);
    useImperativeHandle(ref, () => ({
        setCameraPosition(config = {}) {
            map.current?.setCameraPosition({
                camera: config,
                animated: (config.duration ?? 0) > 0,
                duration: config.duration,
            });
        },
        async selectMarker(id, options) {
            await map.current?.selectMarker(id, options);
        },
    }));
    const type = properties?.mapType;
    return (_jsx(Harmony.View, { ...props, ref: map, mapOptions: mapOptions, uiSettings: uiSettings, properties: properties, mapType: type === 'NORMAL' ? 'STANDARD' : type, colorScheme: colorScheme }));
});
//# sourceMappingURL=GoogleMapsView.harmony.js.map