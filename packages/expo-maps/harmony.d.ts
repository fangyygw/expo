import 'expo-maps';
import type * as Google from 'expo-maps/build/google/GoogleMaps.types';
import type { CameraPosition, CameraMoveEvent } from 'expo-maps/build/shared.types';
declare module 'expo-maps' {
  export namespace HarmonyMaps {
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
    export const MapType: {
      readonly STANDARD: 'STANDARD';
      readonly NONE: 'NONE';
      readonly SATELLITE: 'SATELLITE';
      readonly TERRAIN: 'TERRAIN';
      readonly HYBRID: 'HYBRID';
    };
    export type MapType = keyof typeof MapType;
    export const MapColorScheme: {
      readonly LIGHT: 'LIGHT';
      readonly DARK: 'DARK';
      readonly FOLLOW_SYSTEM: 'FOLLOW_SYSTEM';
    };
    export type MapColorScheme = keyof typeof MapColorScheme;
    type Camera = CameraPosition & {
      bearing?: number;
      tilt?: number;
    };
    export type SelectMarkerOptions = {
      zoom?: number;
      moveCamera?: boolean;
    };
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
    export const View: import('react').ForwardRefExoticComponent<
      Omit<MapProps, 'ref'> & import('react').RefAttributes<MapView>
    >;
  }
}
