import { requireNativeView } from 'expo';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Platform, processColor } from 'react-native';
import type * as Google from './google/GoogleMaps.types';
import type { CameraPosition, Coordinates, CameraMoveEvent } from './shared.types';

export type Marker = Google.GoogleMapsMarker & {
  showCallout?: boolean;
  draggable?: boolean;
  zIndex?: number;
};
export type Polyline = Google.GoogleMapsPolyline;
export type Circle = Google.GoogleMapsCircle;
export type Polygon = Google.GoogleMapsPolygon;
export type UserLocation = Google.GoogleMapsUserLocation;
export type ContentPadding = Google.GoogleMapsContentPadding;
export const MapType = {
  STANDARD: 'STANDARD',
  NONE: 'NONE',
  SATELLITE: 'SATELLITE',
  TERRAIN: 'TERRAIN',
  HYBRID: 'HYBRID',
} as const;
export type MapType = keyof typeof MapType;
export const MapColorScheme = {
  LIGHT: 'LIGHT',
  DARK: 'DARK',
  FOLLOW_SYSTEM: 'FOLLOW_SYSTEM',
} as const;
export type MapColorScheme = keyof typeof MapColorScheme;

type Camera = CameraPosition & { bearing?: number; tilt?: number };
export type SelectMarkerOptions = { zoom?: number; moveCamera?: boolean };
export type MapView = {
  setCameraPosition(options: { camera: Camera; animated?: boolean; duration?: number }): void;
  selectMarker(id?: string, options?: SelectMarkerOptions): Promise<void>;
};
export type MapProps = Omit<
  Google.GoogleMapsViewProps,
  'markers' | 'colorScheme' | 'properties' | 'uiSettings' | 'onMarkerClick'
> & {
  initialCamera?: Camera;
  camera?: Camera;
  mapType?: MapType;
  colorScheme?: MapColorScheme;
  markers?: Marker[];
  properties?: Record<string, unknown>;
  uiSettings?: Record<string, unknown>;
  onMarkerClick?: (marker: Marker) => void;
  onCameraIdle?: (event: CameraMoveEvent) => void;
  onMapReady?: () => void;
  onMapError?: (error: { message: string }) => void;
};
const Native =
  String(Platform.OS) === 'harmony' ? requireNativeView<Record<string, unknown>>('ExpoMaps') : null;
const event =
  <T,>(fn?: (value: T) => void) =>
  ({ nativeEvent }: { nativeEvent: T }) =>
    fn?.(nativeEvent);
const point = (fn?: (value: { coordinates: Coordinates }) => void) =>
  event<Coordinates>((coordinates) => fn?.({ coordinates }));
const color = (value: unknown) => (typeof value === 'string' ? processColor(value) : value);

export const View = forwardRef<MapView, MapProps>((props, ref) => {
  const counter = useRef(0);
  const [command, send] = useState<object>();
  const lastControlledCamera = useRef<Camera | undefined>(undefined);
  const cameraRevision = useRef(0);
  if (props.camera !== lastControlledCamera.current) {
    lastControlledCamera.current = props.camera;
    if (props.camera !== undefined) {
      cameraRevision.current += 1;
    }
  }
  useImperativeHandle(
    ref,
    () => ({
      setCameraPosition(input) {
        send({ ...input, index: ++counter.current });
      },
      async selectMarker(id, options) {
        if (id !== undefined && !props.markers?.some((marker) => marker.id === id))
          throw Object.assign(new Error('Marker not found'), { code: 'ERR_MARKER_NOT_FOUND' });
        send({ id, ...options, index: ++counter.current });
      },
    }),
    [props.markers]
  );
  if (!Native) return null;
  return (
    <Native
      {...props}
      command={command}
      camera={props.camera ?? props.cameraPosition}
      cameraRevision={props.camera !== undefined ? cameraRevision.current : 0}
      polylines={props.polylines?.map((item) => ({ ...item, color: color(item.color) }))}
      polygons={props.polygons?.map((item) => ({
        ...item,
        color: color(item.color),
        lineColor: color(item.lineColor),
      }))}
      circles={props.circles?.map((item) => ({
        ...item,
        color: color(item.color),
        lineColor: color(item.lineColor),
      }))}
      onMapReady={props.onMapReady ? () => props.onMapReady?.() : undefined}
      onMapLoaded={props.onMapLoaded ? () => props.onMapLoaded?.() : undefined}
      onCameraMove={event(props.onCameraMove)}
      onCameraIdle={event(props.onCameraIdle)}
      onMapError={event(props.onMapError)}
      onMapClick={point(props.onMapClick)}
      onMapLongClick={point(props.onMapLongClick)}
      onPOIClick={event<{ name: string; position?: Coordinates }>((value) => {
        if (value?.position) {
          props.onPOIClick?.({ name: value.name, coordinates: value.position });
        }
      })}
      onMarkerClick={event(props.onMarkerClick)}
      onCircleClick={event(props.onCircleClick)}
      onPolylineClick={event(props.onPolylineClick)}
      onPolygonClick={event(props.onPolygonClick)}
    />
  );
});
