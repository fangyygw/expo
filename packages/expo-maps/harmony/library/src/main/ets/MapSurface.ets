import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { map, mapCommon, MapComponent } from '@kit.MapKit';
import { BusinessError } from '@kit.BasicServicesKit';

interface Camera {
  coordinates?: mapCommon.LatLng;
  zoom?: number;
  bearing?: number;
  tilt?: number;
}
interface Marker {
  id?: string;
  coordinates: mapCommon.LatLng;
  title?: string;
  snippet?: string;
  draggable?: boolean;
  showCallout?: boolean;
  zIndex?: number;
}
interface Shape {
  id?: string;
  color?: number;
  lineColor?: number;
  width?: number;
  lineWidth?: number;
  coordinates: mapCommon.LatLng[];
  center: mapCommon.LatLng;
  radius: number;
  geodesic?: boolean;
}
interface Insets { start?: number; end?: number; top?: number; bottom?: number; }
interface Command { index: number; camera?: Camera; id?: string; animated?: boolean; moveCamera?: boolean; zoom?: number; }
interface MapProps {
  initialCamera?: Camera;
  camera?: Camera;
  command?: Command;
  markers?: Marker[];
  circles?: Shape[];
  polylines?: Shape[];
  polygons?: Shape[];
  mapType?: string;
  colorScheme?: string;
  contentPadding?: Insets;
  uiSettings?: Record<string, boolean>;
  properties?: Record<string, boolean>;
}
class MapEvent {
  public type: string;
  public data: Object;
  constructor(type: string, data: Object) {
    this.type = type;
    this.data = data;
  }
}

class CameraEvent {
  public coordinates: mapCommon.LatLng;
  public tilt: number;
  public bearing: number;
  public zoom: number;
  public latitudeDelta: number;
  public longitudeDelta: number;
  constructor(controller: map.MapComponentController) {
    const current = controller.getCameraPosition();
    this.coordinates = current.target;
    this.zoom = current.zoom;
    this.bearing = current.bearing ?? 0;
    this.tilt = current.tilt ?? 0;
    const bounds = controller.getProjection().getVisibleRegion().bounds;
    this.latitudeDelta = Math.abs(bounds.northeast.latitude - bounds.southwest.latitude);
    this.longitudeDelta = (bounds.northeast.longitude - bounds.southwest.longitude + 360) % 360;
  }
}

function position(input?: Camera): mapCommon.CameraPosition {
  const target: mapCommon.LatLng = {latitude: input?.coordinates?.latitude ?? 0, longitude: input?.coordinates?.longitude ?? 0};
  return {target: target, zoom: input?.zoom ?? 10, tilt: input?.tilt, bearing: input?.bearing};
}

@Component
export struct MapSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  private options: mapCommon.MapOptions = {position: position()};
  private controller?: map.MapComponentController;
  private markers: Map<string,map.Marker> = new Map();
  private overlays: Map<string,Object> = new Map();
  private cameraKey: string = '';
  private shapesKey: string = '';
  private sequence: number = 0;
  private queue: Promise<void> = Promise.resolve();

  aboutToAppear(): void {
    const input = JSON.parse(this.payload) as MapProps;
    this.options.position = position(input.camera ?? input.initialCamera);
  }
  aboutToDisappear(): void {
    this.controller = undefined;
    this.markers.clear();
    this.overlays.clear();
  }
  private emit(type: string, data: Object = true): void {
    this.ctx.rnInstance.emitDeviceEvent('expo:view:' + this.viewId, new MapEvent(type, data));
  }
  private error(message: string): void {
    const error: Record<string,string> = { 'message': message };
    this.emit('onMapError', error);
  }
  private emitOverlay(type: string, id: string): void {
    const target = this.overlays.get(id);
    if (target) this.emit(type,target);
  }
  private ready = (error: BusinessError, controller: map.MapComponentController): void => {
    if (error) {
      this.error(error.message);
      return;
    }
    this.controller = controller;
    const events = controller.getEventManager();
    events.on('mapLoad', () => this.emit('onMapLoaded'));
    events.on('poiClick', (poi: mapCommon.Poi) => this.emit('onPOIClick', poi));
    events.on('mapClick', (point: mapCommon.LatLng) => this.emit('onMapClick', point));
    events.on('mapLongClick', (point: mapCommon.LatLng) => this.emit('onMapLongClick', point));
    events.on('cameraMove', () => this.emit('onCameraMove', new CameraEvent(controller)));
    events.on('cameraIdle', () => this.emit('onCameraIdle', new CameraEvent(controller)));
    events.on('markerClick', (item: map.Marker) => this.emitOverlay('onMarkerClick', item.getId()));
    events.on('polygonClick', (item: map.MapPolygon) => this.emitOverlay('onPolygonClick', item.getId()));
    events.on('polylineClick', (item: map.MapPolyline) => this.emitOverlay('onPolylineClick', item.getId()));
    events.on('circleClick', (item: map.MapCircle) => this.emitOverlay('onCircleClick', item.getId()));
    this.emit('onMapReady');
    this.update();
  };

  private update(): void {
    const input = JSON.parse(this.payload) as MapProps;
    this.queue = this.queue.then(() => this.apply(input)).catch((error: Error) => this.error(error.message));
  }

  private async apply(input: MapProps): Promise<void> {
    const controller = this.controller;
    if (!controller) return;
    const types: string[] = ['STANDARD','NONE','TERRAIN','SATELLITE','HYBRID'];
    controller.setMapType(Math.max(0, types.indexOf(input.mapType ?? 'STANDARD')) as mapCommon.MapType);
    controller.setDayNightMode(input.colorScheme === 'DARK' ? mapCommon.DayNightMode.NIGHT :
      input.colorScheme === 'LIGHT' ? mapCommon.DayNightMode.DAY : mapCommon.DayNightMode.AUTO);
    const insets = input.contentPadding;
    controller.setPadding({left: insets?.start ?? 0, right: insets?.end ?? 0,
      top: insets?.top ?? 0, bottom: insets?.bottom ?? 0});
    const ui = input.uiSettings;
    controller.setScrollGesturesEnabled(ui?.['scrollGesturesEnabled'] ?? true);
    controller.setZoomGesturesEnabled(ui?.['zoomGesturesEnabled'] ?? true);
    controller.setRotateGesturesEnabled(ui?.['rotateGesturesEnabled'] ?? true);
    controller.setTiltGesturesEnabled(ui?.['tiltGesturesEnabled'] ?? true);
    controller.setZoomControlsEnabled(ui?.['zoomControlsEnabled'] ?? false);
    controller.setCompassControlsEnabled(ui?.['compassEnabled'] ?? true);
    controller.setTrafficEnabled(input.properties?.['isTrafficEnabled'] ?? false);
    if (input.properties?.['isMyLocationEnabled'] !== undefined) {
      controller.setMyLocationEnabled(input.properties['isMyLocationEnabled']);
    }
    const key = JSON.stringify(input.camera ?? null);
    if (input.camera && key !== this.cameraKey) controller.moveCamera(map.newCameraPosition(position(input.camera)));
    this.cameraKey = key;
    const shapes = JSON.stringify([input.markers,input.circles,input.polygons,input.polylines]);
    if (shapes !== this.shapesKey) {
      controller.clear();
      this.markers.clear();
      this.overlays.clear();
      for (const pin of input.markers ?? []) {
        const marker = await controller.addMarker({position: pin.coordinates, title: pin.title, snippet: pin.snippet,
          clickable: true, draggable: pin.draggable, zIndex: pin.zIndex});
        this.markers.set(pin.id ?? marker.getId(),marker);
        this.overlays.set(marker.getId(),pin);
      }
      for (const line of input.polylines ?? []) {
        const shape = await controller.addPolyline({points: line.coordinates, color: line.color, width: line.width,
          geodesic: line.geodesic, clickable: true});
        this.overlays.set(shape.getId(),line);
      }
      for (const area of input.polygons ?? []) {
        const shape = await controller.addPolygon({points: area.coordinates, fillColor: area.color,
          strokeColor: area.lineColor, strokeWidth: area.lineWidth, clickable: true});
        this.overlays.set(shape.getId(),area);
      }
      for (const circle of input.circles ?? []) {
        const shape = await controller.addCircle({center: circle.center, radius: circle.radius, fillColor: circle.color,
          strokeColor: circle.lineColor, strokeWidth: circle.lineWidth, clickable: true});
        this.overlays.set(shape.getId(),circle);
      }
      this.shapesKey = shapes;
    }
    const command = input.command;
    if (!command || this.sequence === command.index) return;
    this.sequence = command.index;
    if (command.camera) {
      const update = map.newCameraPosition(position(command.camera));
      if (command.animated) controller.animateCamera(update, 300);
      else controller.moveCamera(update);
    } else {
      this.markers.forEach((marker: map.Marker, key: string) => {
        marker.setInfoWindowVisible(command.id === key);
        if (command.id === key && command.moveCamera !== false) {
          const camera: mapCommon.CameraPosition = { target: marker.getPosition(),
            zoom: command.zoom ?? controller.getCameraPosition().zoom };
          controller.animateCamera(map.newCameraPosition(camera), 300);
        }
      });
    }
  }

  build() {
    MapComponent({ mapOptions: this.options, mapCallback: this.ready })
      .width('100%')
      .height('100%')
  }
}
