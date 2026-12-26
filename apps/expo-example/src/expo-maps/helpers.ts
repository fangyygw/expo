import Constants from 'expo-constants';
import type { HarmonyMaps as HarmonyMapsNamespace } from 'expo-maps';
import * as ExpoMaps from 'expo-maps';
import type { CameraMoveEvent, Coordinates } from 'expo-maps';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import { CaseConditionError } from '../registry';

export type { HarmonyMapsNamespace };

export type HarmonyMapsNativeModule = {
  getPermissionsAsync?: () => Promise<unknown>;
  requestPermissionsAsync?: () => Promise<unknown>;
};

export function getMapsNativeModule(): HarmonyMapsNativeModule | null {
  return requireOptionalNativeModule<HarmonyMapsNativeModule>('ExpoMaps');
}

export function getHarmonyMaps(): typeof HarmonyMapsNamespace | null {
  const candidate = (ExpoMaps as unknown as { HarmonyMaps?: typeof HarmonyMapsNamespace }).HarmonyMaps;
  return candidate ?? null;
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

export const BEIJING: Coordinates = { latitude: 39.9042, longitude: 116.4074 };
export const SHANGHAI: Coordinates = { latitude: 31.2304, longitude: 121.4737 };
export const SHENZHEN: Coordinates = { latitude: 22.5431, longitude: 114.0579 };

export const PALACE: Coordinates = { latitude: 39.9163, longitude: 116.3972 };
export const TOWER: Coordinates = { latitude: 39.9087, longitude: 116.3975 };
export const LAKE: Coordinates = { latitude: 39.9254, longitude: 116.3888 };
export const TEMPLE: Coordinates = { latitude: 39.8822, longitude: 116.4066 };

export const BASE_MARKERS: HarmonyMapsNamespace.Marker[] = [
  { id: 'palace', coordinates: PALACE, title: '故宫', snippet: '1417 年建成', zIndex: 2 },
  { id: 'tower', coordinates: TOWER, title: '景山公园', snippet: '中轴线制高点', zIndex: 1 },
  { id: 'lake', coordinates: LAKE, title: '北海公园', snippet: '可长按拖拽', draggable: true },
  { id: 'silent', coordinates: BEIJING, title: '无弹窗标记', showCallout: false },
];

export const BASE_POLYLINES: HarmonyMapsNamespace.Polyline[] = [
  {
    id: 'walk',
    coordinates: [PALACE, TOWER, LAKE],
    color: '#1976D2CC',
    width: 6,
    geodesic: true,
  },
];

export const BASE_POLYGONS: HarmonyMapsNamespace.Polygon[] = [
  {
    id: 'district',
    coordinates: [
      { latitude: 39.92, longitude: 116.4 },
      { latitude: 39.92, longitude: 116.42 },
      { latitude: 39.9, longitude: 116.42 },
      { latitude: 39.9, longitude: 116.4 },
    ],
    color: '#2196F322',
    lineColor: '#2196F3',
    lineWidth: 2,
  },
];

export const BASE_CIRCLES: HarmonyMapsNamespace.Circle[] = [
  {
    id: 'range',
    center: BEIJING,
    radius: 1200,
    color: '#F4433622',
    lineColor: '#F44336',
    lineWidth: 2,
  },
];

export function formatCoords(coords?: Coordinates): string {
  if (!coords || coords.latitude === undefined || coords.longitude === undefined) {
    return '—';
  }
  return `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
}

export function formatCameraMove(event: CameraMoveEvent | null): string {
  if (!event) {
    return '等待 onCameraMove';
  }
  return `${formatCoords(event.coordinates)} · z=${event.zoom.toFixed(2)} · Δ(${event.latitudeDelta.toFixed(3)}, ${event.longitudeDelta.toFixed(3)})`;
}

const MAP_SERVICE_ERROR_PATTERN =
  /100260000[2345]|authentication|permission is not enabled|connect to the map kit|network is unavailable/i;

export function hasAndroidGoogleMapsApiKey(): boolean {
  if (Platform.OS !== 'android') return true;
  return Boolean(Constants.expoConfig?.android?.config?.googleMaps?.apiKey);
}

export function assertMapReadyOrCondition(ready: boolean, mapError: string): void {
  if (mapError) {
    if (MAP_SERVICE_ERROR_PATTERN.test(mapError)) {
      throw new CaseConditionError(
        Platform.OS === 'android'
          ? `Google Maps 服务不可用（${mapError}）：请确认设备具备 GMS 服务、已配置 Google Maps API Key 且网络连接正常。`
          : `HarmonyOS Map Kit 服务不可用（${mapError}）：请在 AGC 开通地图服务、配置 client_id 与签名指纹并确保网络连接正常。`
      );
    }
    throw new Error(`地图触发 onMapError：${mapError}`);
  }
  if (!ready) {
    throw new CaseConditionError(
      Platform.OS === 'android'
        ? '地图尚未触发 onMapReady / onMapLoaded，请稍候片刻重试或确认当前设备具备 GMS 服务并已配置 Google Maps API Key。'
        : '地图尚未触发 onMapReady，请稍候片刻重试或确认当前设备支持 HMS Map Kit。'
    );
  }
}
