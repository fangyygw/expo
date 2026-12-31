import {
  AsyncFunction,
  Events,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View,
} from '@expo-rnoh/expo-modules-core';

export class MapsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoMaps');
      const permissions = new ExpoPermissions(this.appContext);
      AsyncFunction('getPermissionsAsync', async () => permissions.check('ohos.permission.APPROXIMATELY_LOCATION'));
      AsyncFunction('requestPermissionsAsync', async () => {
        const result = await permissions.request([
          'ohos.permission.APPROXIMATELY_LOCATION',
          'ohos.permission.LOCATION',
        ]);
        if (!result.granted) {
          const approx = permissions.check('ohos.permission.APPROXIMATELY_LOCATION');
          if (approx.granted) {
            return approx;
          }
        }
        return result;
      });
      View('default', () => {
        Props([
          'initialCamera', 'camera', 'cameraRevision', 'mapType', 'colorScheme', 'contentPadding', 'uiSettings',
          'properties', 'command', 'markers', 'polygons', 'polylines', 'circles', 'userLocation',
        ]);
        Events([
          'onMapReady', 'onMapLoaded', 'onMapClick', 'onMapLongClick', 'onMarkerClick', 'onCircleClick',
          'onPolylineClick', 'onPolygonClick', 'onMapError', 'onCameraMove', 'onCameraIdle', 'onPOIClick',
        ]);
      });
    });
  }
}
