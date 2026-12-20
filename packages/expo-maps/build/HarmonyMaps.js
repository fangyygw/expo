import { jsx as _jsx } from "react/jsx-runtime";
import { requireNativeView } from 'expo';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Platform, processColor } from 'react-native';
export const MapType = {
    STANDARD: 'STANDARD',
    NONE: 'NONE',
    SATELLITE: 'SATELLITE',
    TERRAIN: 'TERRAIN',
    HYBRID: 'HYBRID',
};
export const MapColorScheme = {
    LIGHT: 'LIGHT',
    DARK: 'DARK',
    FOLLOW_SYSTEM: 'FOLLOW_SYSTEM',
};
const Native = String(Platform.OS) === 'harmony' ? requireNativeView('ExpoMaps') : null;
const event = (fn) => ({ nativeEvent }) => fn?.(nativeEvent);
const point = (fn) => event((coordinates) => fn?.({ coordinates }));
const color = (value) => (typeof value === 'string' ? processColor(value) : value);
export const View = forwardRef((props, ref) => {
    const counter = useRef(0);
    const [command, send] = useState();
    useImperativeHandle(ref, () => ({
        setCameraPosition(input) {
            send({ ...input, index: ++counter.current });
        },
        async selectMarker(id, options) {
            if (id !== undefined && !props.markers?.some((marker) => marker.id === id))
                throw Object.assign(new Error('Marker not found'), { code: 'ERR_MARKER_NOT_FOUND' });
            send({ id, ...options, index: ++counter.current });
        },
    }), [props.markers]);
    if (!Native)
        return null;
    return (_jsx(Native, { ...props, command: command, camera: props.camera ?? props.cameraPosition, polylines: props.polylines?.map((item) => ({ ...item, color: color(item.color) })), polygons: props.polygons?.map((item) => ({
            ...item,
            color: color(item.color),
            lineColor: color(item.lineColor),
        })), circles: props.circles?.map((item) => ({
            ...item,
            color: color(item.color),
            lineColor: color(item.lineColor),
        })), onMapReady: props.onMapReady ? () => props.onMapReady?.() : undefined, onMapLoaded: props.onMapLoaded ? () => props.onMapLoaded?.() : undefined, onCameraMove: event(props.onCameraMove), onCameraIdle: event(props.onCameraIdle), onMapError: event(props.onMapError), onMapClick: point(props.onMapClick), onMapLongClick: point(props.onMapLongClick), onPOIClick: event((value) => props.onPOIClick?.({ name: value.name, coordinates: value.position })), onMarkerClick: event(props.onMarkerClick), onCircleClick: event(props.onCircleClick), onPolylineClick: event(props.onPolylineClick), onPolygonClick: event(props.onPolygonClick) }));
});
//# sourceMappingURL=HarmonyMaps.js.map