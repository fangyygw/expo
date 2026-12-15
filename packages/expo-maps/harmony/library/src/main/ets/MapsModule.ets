import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';
import { ExpoPermissions } from '@expo-rnoh/expo-modules-core';

export class MapsModule extends ExpoModule {
  public name: string = 'ExpoMaps';
  constructor(context: ExpoModuleContext) {
    super(context);
    const permissions = new ExpoPermissions(context);
    this.methods.set('getPermissionsAsync', async () => permissions.check('ohos.permission.APPROXIMATELY_LOCATION'));
    this.methods.set('requestPermissionsAsync', () => {
      return permissions.request(['ohos.permission.APPROXIMATELY_LOCATION','ohos.permission.LOCATION']);
    });
    this.views['default'] = new ExpoViewConfig(
      ['initialCamera','camera','mapType','colorScheme','contentPadding','uiSettings','properties','command',
        'markers','polygons','polylines','circles','userLocation'],
      ['onMapReady','onMapLoaded','onMapClick','onMapLongClick','onMarkerClick','onCircleClick',
        'onPolylineClick','onPolygonClick','onMapError','onCameraMove','onCameraIdle','onPOIClick']);
  }
}
