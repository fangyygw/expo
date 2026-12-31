import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { emitExpoViewEvent, resourcesByAbility, sharedObjectsByAbility, SharedRef } from '@expo-rnoh/expo-modules-core';
import { BusinessError } from '@kit.BasicServicesKit';
import { image } from '@kit.ImageKit';
import { geoLocationManager } from '@kit.LocationKit';
import { map, mapCommon, MapComponent } from '@kit.MapKit';

interface Camera {
  coordinates?: mapCommon.LatLng;
  zoom?: number;
  bearing?: number;
  tilt?: number;
}

interface Anchor {
  x?: number;
  y?: number;
}

interface MarkerPayload {
  id?: string;
  coordinates?: mapCommon.LatLng;
  title?: string;
  snippet?: string;
  draggable?: boolean;
  showCallout?: boolean;
  zIndex?: number;
  anchor?: Anchor;
  icon?: Object;
}

interface ShapePayload {
  id?: string;
  color?: number;
  lineColor?: number;
  width?: number;
  lineWidth?: number;
  coordinates?: mapCommon.LatLng[];
  center?: mapCommon.LatLng;
  radius?: number;
  geodesic?: boolean;
}

interface Insets {
  start?: number;
  end?: number;
  top?: number;
  bottom?: number;
}

interface Command {
  index: number;
  camera?: Camera;
  id?: string;
  animated?: boolean;
  duration?: number;
  moveCamera?: boolean;
  zoom?: number;
}

interface UserLocationPayload {
  coordinates?: mapCommon.LatLng;
  followUserLocation?: boolean;
}

interface MapUISettingsPayload {
  scrollGesturesEnabled?: boolean;
  zoomGesturesEnabled?: boolean;
  rotateGesturesEnabled?: boolean;
  rotationGesturesEnabled?: boolean;
  tiltGesturesEnabled?: boolean;
  zoomControlsEnabled?: boolean;
  compassEnabled?: boolean;
  scaleBarEnabled?: boolean;
  myLocationButtonEnabled?: boolean;
}

interface MapPropertiesPayload {
  isTrafficEnabled?: boolean;
  isMyLocationEnabled?: boolean;
  isBuildingEnabled?: boolean;
  isIndoorEnabled?: boolean;
  minZoomPreference?: number;
  maxZoomPreference?: number;
}

interface MapProps {
  initialCamera?: Camera;
  camera?: Camera;
  cameraRevision?: number;
  command?: Command;
  markers?: MarkerPayload[];
  circles?: ShapePayload[];
  polylines?: ShapePayload[];
  polygons?: ShapePayload[];
  mapType?: string;
  colorScheme?: string;
  contentPadding?: Insets;
  uiSettings?: MapUISettingsPayload;
  properties?: MapPropertiesPayload;
  userLocation?: UserLocationPayload;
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
    let latDelta = 0;
    let lngDelta = 0;
    try {
      const bounds = controller.getProjection().getVisibleRegion().bounds;
      latDelta = Math.abs(bounds.northeast.latitude - bounds.southwest.latitude);
      lngDelta = (bounds.northeast.longitude - bounds.southwest.longitude + 360) % 360;
    } catch (_error) {
      latDelta = 0;
      lngDelta = 0;
    }
    this.latitudeDelta = latDelta;
    this.longitudeDelta = lngDelta;
  }
}

function isValidLatLng(point?: mapCommon.LatLng): boolean {
  return (
    point !== undefined &&
    point !== null &&
    typeof point.latitude === 'number' &&
    typeof point.longitude === 'number' &&
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude)
  );
}

function position(input?: Camera, fallback?: mapCommon.CameraPosition): mapCommon.CameraPosition {
  const target: mapCommon.LatLng = {
    latitude: input?.coordinates?.latitude ?? fallback?.target.latitude ?? 0,
    longitude: input?.coordinates?.longitude ?? fallback?.target.longitude ?? 0,
  };
  return {
    target: target,
    zoom: input?.zoom ?? fallback?.zoom ?? 10,
    tilt: input?.tilt ?? fallback?.tilt,
    bearing: input?.bearing ?? fallback?.bearing,
  };
}

function resolveMapType(mapType?: string): mapCommon.MapType {
  switch (mapType) {
    case 'NONE':
      return mapCommon.MapType.NONE;
    case 'TERRAIN':
      return mapCommon.MapType.TERRAIN;
    case 'SATELLITE':
      return mapCommon.MapType.SATELLITE;
    case 'HYBRID':
      return mapCommon.MapType.HYBRID;
    default:
      return mapCommon.MapType.STANDARD;
  }
}

function clampZoom(value: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(20, Math.max(2, value));
}

@Component
export struct MapSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop tag: number = 0;
  @Prop props: Record<string, Object> = {};
  @Prop @Watch('update') revision: number = 0;
  private options: mapCommon.MapOptions = { position: position() };
  private controller?: map.MapComponentController;
  private destroyed: boolean = false;
  private markers: Map<string, map.Marker> = new Map();
  private overlays: Map<string, Object> = new Map();
  private silentMarkers: Set<string> = new Set();
  private ownedMarkerIcons: image.PixelMap[] = [];
  private cameraKey: string = '';
  private cameraRevision: number = 0;
  private shapesKey: string = '';
  private userLocKey: string = '';
  private hasInjectedUserLocation: boolean = false;
  private sequence: number = 0;
  private queue: Promise<void> = Promise.resolve();
  private onMapLoadCb = (): void => {
    this.emit('onMapLoaded');
  };
  private onPoiClickCb = (poi: mapCommon.Poi): void => {
    this.emit('onPOIClick', poi);
  };
  private onMapClickCb = (point: mapCommon.LatLng): void => {
    this.emit('onMapClick', point);
  };
  private onMapLongClickCb = (point: mapCommon.LatLng): void => {
    this.emit('onMapLongClick', point);
  };
  private onCameraMoveCb = (): void => {
    if (this.controller) {
      this.emit('onCameraMove', new CameraEvent(this.controller));
    }
  };
  private onCameraIdleCb = (): void => {
    if (this.controller) {
      this.emit('onCameraIdle', new CameraEvent(this.controller));
    }
  };
  private onMarkerClickCb = (item: map.Marker): void => {
    const markerId = item.getId();
    if (this.silentMarkers.has(markerId)) {
      item.setInfoWindowVisible(false);
    }
    this.emitOverlay('onMarkerClick', markerId);
  };
  private onPolygonClickCb = (item: map.MapPolygon): void => {
    this.emitOverlay('onPolygonClick', item.getId());
  };
  private onPolylineClickCb = (item: map.MapPolyline): void => {
    this.emitOverlay('onPolylineClick', item.getId());
  };
  private onCircleClickCb = (item: map.MapCircle): void => {
    this.emitOverlay('onCircleClick', item.getId());
  };

  aboutToAppear(): void {
    this.destroyed = false;
    const input = (this.props as Object) as MapProps;
    this.options.position = position(input.camera ?? input.initialCamera);
  }

  private unregisterEvents(controller: map.MapComponentController): void {
    try {
      const events = controller.getEventManager();
      events.off('mapLoad', this.onMapLoadCb);
      events.off('poiClick', this.onPoiClickCb);
      events.off('mapClick', this.onMapClickCb);
      events.off('mapLongClick', this.onMapLongClickCb);
      events.off('cameraMove', this.onCameraMoveCb);
      events.off('cameraIdle', this.onCameraIdleCb);
      events.off('markerClick', this.onMarkerClickCb);
      events.off('polygonClick', this.onPolygonClickCb);
      events.off('polylineClick', this.onPolylineClickCb);
      events.off('circleClick', this.onCircleClickCb);
    } catch (_error) {
      // Ignore event cleanup failures during teardown.
    }
  }

  aboutToDisappear(): void {
    this.destroyed = true;
    const controller = this.controller;
    this.controller = undefined;
    if (controller) {
      this.unregisterEvents(controller);
      try {
        controller.hide();
      } catch (_error) {
        // Ignore hide failures during teardown.
      }
    }
    this.releaseMarkerIcons();
    this.markers.clear();
    this.overlays.clear();
    this.silentMarkers.clear();
    this.cameraKey = '';
    this.cameraRevision = 0;
    this.shapesKey = '';
    this.userLocKey = '';
    this.hasInjectedUserLocation = false;
  }

  private emit(type: string, data: Object = true): void {
    emitExpoViewEvent(this.ctx, this.tag, this.viewId, type, data);
  }

  private error(message: string): void {
    const errPayload: Record<string, string> = { 'message': message };
    this.emit('onMapError', errPayload);
  }

  private emitOverlay(type: string, id: string): void {
    const target = this.overlays.get(id);
    if (target) {
      this.emit(type, target);
    }
  }

  private releaseMarkerIcons(): void {
    const icons = this.ownedMarkerIcons;
    this.ownedMarkerIcons = [];
    for (const pixelMap of icons) {
      try {
        pixelMap.release().catch(() => {});
      } catch (_error) {
        // Ignore cleanup errors for already-released PixelMaps.
      }
    }
  }

  private cloneMarkerPixelMap(source?: image.PixelMap): image.PixelMap | undefined {
    if (!source) {
      return undefined;
    }
    try {
      const cloned = source.cloneSync();
      this.ownedMarkerIcons.push(cloned);
      return cloned;
    } catch (_error) {
      return undefined;
    }
  }

  private resolveMarkerIcon(icon?: Object): image.PixelMap | string | undefined {
    if (icon === undefined || icon === null) {
      return undefined;
    }
    if (typeof icon === 'number') {
      try {
        const iconId = icon as number;
        const shared = sharedObjectsByAbility.get(this.ctx.uiAbilityContext)?.getOrNull(iconId);
        if (shared instanceof SharedRef && shared.nativeRefType === 'image') {
          return this.cloneMarkerPixelMap((shared as SharedRef<image.PixelMap>).ref);
        }
        const resources = resourcesByAbility.get(this.ctx.uiAbilityContext);
        if (resources) {
          return this.cloneMarkerPixelMap(resources.get(iconId, 'image') as image.PixelMap);
        }
      } catch (_error) {
        return undefined;
      }
      return undefined;
    }
    if (typeof icon === 'string') {
      const value = icon as string;
      return value.length > 0 ? value : undefined;
    }
    return undefined;
  }

  private ready = (error: BusinessError, controller: map.MapComponentController): void => {
    if (error) {
      const detail = error.code !== undefined ? `[${error.code}] ${error.message}` : error.message;
      this.error(detail);
      return;
    }
    if (this.destroyed) {
      try {
        controller.hide();
      } catch (_hideError) {
        // Ignore hide failures on unmounted surface.
      }
      return;
    }
    this.controller = controller;
    const events = controller.getEventManager();
    events.on('mapLoad', this.onMapLoadCb);
    events.on('poiClick', this.onPoiClickCb);
    events.on('mapClick', this.onMapClickCb);
    events.on('mapLongClick', this.onMapLongClickCb);
    events.on('cameraMove', this.onCameraMoveCb);
    events.on('cameraIdle', this.onCameraIdleCb);
    events.on('markerClick', this.onMarkerClickCb);
    events.on('polygonClick', this.onPolygonClickCb);
    events.on('polylineClick', this.onPolylineClickCb);
    events.on('circleClick', this.onCircleClickCb);
    this.emit('onMapReady');
    try {
      this.emit('onCameraMove', new CameraEvent(controller));
    } catch (_error) {
      // Initial projection may not be ready yet; cameraMove event will emit once laid out.
    }
    this.update();
  };

  private update(): void {
    const input = (this.props as Object) as MapProps;
    this.queue = this.queue
      .then(() => this.apply(input))
      .catch((error: Error) => this.error(error.message));
  }

  private async apply(input: MapProps): Promise<void> {
    const controller = this.controller;
    if (!controller || this.destroyed) {
      return;
    }

    try {
      controller.setMapType(resolveMapType(input.mapType));
    } catch (_error) {
      // Some map builds or unconfigured keys reject unsupported map types.
    }
    controller.setDayNightMode(
      input.colorScheme === 'DARK'
        ? mapCommon.DayNightMode.NIGHT
        : input.colorScheme === 'LIGHT'
          ? mapCommon.DayNightMode.DAY
          : mapCommon.DayNightMode.AUTO
    );

    const insets = input.contentPadding;
    controller.setPadding({
      left: insets?.start ?? 0,
      right: insets?.end ?? 0,
      top: insets?.top ?? 0,
      bottom: insets?.bottom ?? 0,
    });

    const ui = input.uiSettings;
    controller.setScrollGesturesEnabled(ui?.scrollGesturesEnabled ?? true);
    controller.setZoomGesturesEnabled(ui?.zoomGesturesEnabled ?? true);
    controller.setRotateGesturesEnabled(ui?.rotationGesturesEnabled ?? ui?.rotateGesturesEnabled ?? true);
    controller.setTiltGesturesEnabled(ui?.tiltGesturesEnabled ?? true);
    controller.setZoomControlsEnabled(ui?.zoomControlsEnabled ?? false);
    controller.setCompassControlsEnabled(ui?.compassEnabled ?? true);
    controller.setScaleControlsEnabled(ui?.scaleBarEnabled ?? false);

    const props = input.properties;
    controller.setTrafficEnabled(props?.isTrafficEnabled ?? false);
    controller.setBuildingEnabled(props?.isBuildingEnabled ?? true);
    if (props?.isIndoorEnabled !== undefined) {
      try {
        controller.setIndoorMapEnabled(props.isIndoorEnabled);
      } catch (_error) {
        // Indoor map layer requires API 19+ / supported map build.
      }
    }

    const minZoom = props?.minZoomPreference !== undefined ? clampZoom(props.minZoomPreference, 2) : 2;
    const maxZoom = props?.maxZoomPreference !== undefined ? clampZoom(props.maxZoomPreference, 20) : 20;
    const effectiveMin = Math.min(minZoom, maxZoom);
    const effectiveMax = Math.max(minZoom, maxZoom);
    controller.setMinZoom(effectiveMin);
    controller.setMaxZoom(effectiveMax);

    this.applyUserLocation(controller, input.userLocation, props);
    controller.setMyLocationControlsEnabled(ui?.myLocationButtonEnabled ?? false);

    const key = JSON.stringify(input.camera ?? null);
    const rev = input.cameraRevision ?? 0;
    const cameraValueChanged = key !== this.cameraKey;
    const cameraRevisionChanged = rev > 0 && rev !== this.cameraRevision;
    if (input.camera && (cameraValueChanged || cameraRevisionChanged)) {
      controller.moveCamera(map.newCameraPosition(position(input.camera, controller.getCameraPosition())));
    }
    this.cameraKey = key;
    this.cameraRevision = rev;

    const shapes = JSON.stringify([input.markers, input.circles, input.polygons, input.polylines]);
    if (shapes !== this.shapesKey) {
      controller.clear();
      this.releaseMarkerIcons();
      this.markers.clear();
      this.overlays.clear();
      this.silentMarkers.clear();

      for (const pin of input.markers ?? []) {
        if (this.destroyed || this.controller !== controller) {
          this.releaseMarkerIcons();
          return;
        }
        if (!isValidLatLng(pin.coordinates)) {
          continue;
        }
        try {
          const markerOptions: mapCommon.MarkerOptions = {
            position: pin.coordinates!,
            clickable: true,
          };
          if (pin.showCallout !== false) {
            if (pin.title !== undefined) {
              markerOptions.title = pin.title;
            }
            if (pin.snippet !== undefined) {
              markerOptions.snippet = pin.snippet;
            }
          }
          if (pin.draggable !== undefined) {
            markerOptions.draggable = pin.draggable;
          }
          if (pin.zIndex !== undefined) {
            markerOptions.zIndex = pin.zIndex;
          }
          if (pin.anchor?.x !== undefined) {
            markerOptions.anchorU = pin.anchor.x;
          }
          if (pin.anchor?.y !== undefined) {
            markerOptions.anchorV = pin.anchor.y;
          }
          const resolvedIcon = this.resolveMarkerIcon(pin.icon);
          if (resolvedIcon !== undefined) {
            markerOptions.icon = resolvedIcon;
          }
          const marker = await controller.addMarker(markerOptions);
          if (this.destroyed || this.controller !== controller) {
            return;
          }
          if (pin.showCallout === false) {
            this.silentMarkers.add(marker.getId());
          }
          this.markers.set(pin.id ?? marker.getId(), marker);
          this.overlays.set(marker.getId(), pin);
        } catch (_error) {
          // Skip invalid marker entry without breaking remaining markers.
        }
      }

      for (const line of input.polylines ?? []) {
        if (this.destroyed || this.controller !== controller) {
          return;
        }
        if (!line.coordinates || line.coordinates.length < 2) {
          continue;
        }
        const validPoints = line.coordinates.filter((pt: mapCommon.LatLng) => isValidLatLng(pt));
        if (validPoints.length < 2) {
          continue;
        }
        try {
          const shape = await controller.addPolyline({
            points: validPoints,
            color: line.color,
            width: line.width,
            geodesic: line.geodesic,
            clickable: true,
          });
          if (this.destroyed || this.controller !== controller) {
            return;
          }
          this.overlays.set(shape.getId(), line);
        } catch (_error) {
          // Skip invalid polyline entry without blocking valid overlays.
        }
      }

      for (const area of input.polygons ?? []) {
        if (this.destroyed || this.controller !== controller) {
          return;
        }
        if (!area.coordinates || area.coordinates.length < 3) {
          continue;
        }
        const validPoints = area.coordinates.filter((pt: mapCommon.LatLng) => isValidLatLng(pt));
        if (validPoints.length < 3) {
          continue;
        }
        try {
          const shape = await controller.addPolygon({
            points: validPoints,
            fillColor: area.color,
            strokeColor: area.lineColor,
            strokeWidth: area.lineWidth,
            clickable: true,
          });
          if (this.destroyed || this.controller !== controller) {
            return;
          }
          this.overlays.set(shape.getId(), area);
        } catch (_error) {
          // Skip invalid polygon entry without blocking valid overlays.
        }
      }

      for (const circle of input.circles ?? []) {
        if (this.destroyed || this.controller !== controller) {
          return;
        }
        if (!isValidLatLng(circle.center) || circle.radius === undefined || !(circle.radius > 0)) {
          continue;
        }
        try {
          const shape = await controller.addCircle({
            center: circle.center!,
            radius: circle.radius,
            fillColor: circle.color,
            strokeColor: circle.lineColor,
            strokeWidth: circle.lineWidth,
            clickable: true,
          });
          if (this.destroyed || this.controller !== controller) {
            return;
          }
          this.overlays.set(shape.getId(), circle);
        } catch (_error) {
          // Skip invalid circle entry without blocking valid overlays.
        }
      }

      this.shapesKey = shapes;
    }

    if (this.destroyed || this.controller !== controller) {
      return;
    }
    const command = input.command;
    if (!command || this.sequence === command.index) {
      return;
    }
    this.sequence = command.index;
    if (command.camera) {
      const update = map.newCameraPosition(position(command.camera, controller.getCameraPosition()));
      if (command.animated) {
        const duration = command.duration !== undefined && command.duration > 0 ? command.duration : 300;
        controller.animateCamera(update, duration);
      } else {
        controller.moveCamera(update);
      }
    } else {
      this.markers.forEach((marker: map.Marker, key: string) => {
        const isTarget = command.id !== undefined && command.id === key;
        if (isTarget && !this.silentMarkers.has(marker.getId())) {
          marker.setInfoWindowVisible(true);
        } else {
          marker.setInfoWindowVisible(false);
        }
        if (isTarget && command.moveCamera !== false) {
          const current = controller.getCameraPosition();
          const camera: mapCommon.CameraPosition = {
            target: marker.getPosition(),
            zoom: command.zoom ?? current.zoom,
            bearing: current.bearing,
            tilt: current.tilt,
          };
          controller.animateCamera(map.newCameraPosition(camera), 300);
        }
      });
    }
  }

  private applyUserLocation(
    controller: map.MapComponentController,
    userLocation?: UserLocationPayload,
    props?: MapPropertiesPayload
  ): void {
    const locKey = JSON.stringify(userLocation ?? null);
    if (userLocation && isValidLatLng(userLocation.coordinates)) {
      const coords = userLocation.coordinates!;
      try {
        controller.setMyLocationEnabled(true);
        const location: geoLocationManager.Location = {
          latitude: coords.latitude,
          longitude: coords.longitude,
          altitude: 0,
          accuracy: 10,
          speed: 0,
          timeStamp: Date.now(),
          direction: 0,
          timeSinceBoot: 0,
        };
        controller.setMyLocation(location);
        this.hasInjectedUserLocation = true;
        if (userLocation.followUserLocation && locKey !== this.userLocKey) {
          const current = controller.getCameraPosition();
          const target: mapCommon.CameraPosition = {
            target: coords,
            zoom: current.zoom,
            bearing: current.bearing,
            tilt: current.tilt,
          };
          controller.animateCamera(map.newCameraPosition(target), 300);
        }
      } catch (_error) {
        // Location layer may require runtime location permission.
      }
    } else if (props?.isMyLocationEnabled !== undefined) {
      try {
        controller.setMyLocationEnabled(props.isMyLocationEnabled);
      } catch (_error) {
        // Ignore if permission is not granted.
      }
      this.hasInjectedUserLocation = false;
    } else if (this.hasInjectedUserLocation) {
      try {
        controller.setMyLocationEnabled(false);
      } catch (_error) {
        // Ignore cleanup failure.
      }
      this.hasInjectedUserLocation = false;
    }
    this.userLocKey = locKey;
  }

  build() {
    if (!canIUse('SystemCapability.Map.Core')) {
      Column() {
        Text('当前设备不支持 Map Kit 能力')
          .fontSize(14)
          .fontColor('#666666')
      }
      .width('100%')
      .height('100%')
      .justifyContent(FlexAlign.Center)
    } else {
      MapComponent({ mapOptions: this.options, mapCallback: this.ready })
        .width('100%')
        .height('100%')
    }
  }
}
