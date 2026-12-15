import { geoLocationManager as geo } from '@kit.LocationKit';
import { sensor } from '@kit.SensorServiceKit';
import { abilityAccessCtrl } from '@kit.AbilityKit';
import { MotionWatch } from './MotionWatch';
import { LocationTasks } from './LocationTasks';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { ExpoPermissions } from '@expo-rnoh/expo-modules-core';

interface Options {
  timeInterval?: number;
  distanceInterval?: number;
  accuracy?: number;
  maxAge?: number;
  requiredAccuracy?: number;
}

class Coordinates {
  public latitude: number;
  public longitude: number;
  public altitude: number;
  public accuracy: number;
  public altitudeAccuracy: number | null;
  public heading: number;
  public speed: number;

  constructor(value: geo.Location) {
    this.latitude = value.latitude;
    this.longitude = value.longitude;
    this.altitude = value.altitude;
    this.accuracy = value.accuracy;
    this.altitudeAccuracy = value.altitudeAccuracy ?? null;
    this.heading = value.direction;
    this.speed = value.speed;
  }
}

class Fix {
  public coords: Coordinates;
  public timestamp: number;
  public mocked: boolean;
  constructor(value: geo.Location) {
    this.coords = new Coordinates(value);
    this.timestamp = value.timeStamp;
    this.mocked = value.isFromMock ?? false;
  }
}

class LocationUpdate {
  public watchId: number;
  public location: Fix;
  constructor(id: number, value: geo.Location) {
    this.watchId = id;
    this.location = new Fix(value);
  }
}

class Heading {
  public trueHeading: number = -1;
  public magHeading: number;
  public accuracy: number;
  constructor(value: sensor.OrientationResponse) {
    this.magHeading = (value.alpha + 360) % 360;
    this.accuracy = value.accuracy ?? 0;
  }
}

class HeadingUpdate {
  public watchId: number;
  public heading: Heading;
  constructor(id: number, value: sensor.OrientationResponse) {
    this.watchId = id;
    this.heading = new Heading(value);
  }
}

class Status {
  public locationServicesEnabled: boolean = geo.isLocationEnabled();
  public backgroundModeEnabled: boolean = false;
}

class Address {
  public city: string | null;
  public country: string | null;
  public district: string | null;
  public isoCountryCode: string | null;
  public name: string | null;
  public postalCode: string | null;
  public region: string | null;
  public street: string | null;
  public streetNumber: string | null;
  public subregion: string | null;
  public formattedAddress: string | null;
  public timezone: string | null = null;
  constructor(item: geo.GeoAddress) {
    this.city = item.locality ?? null;
    this.country = item.countryName ?? null;
    this.district = item.subLocality ?? null;
    this.isoCountryCode = item.countryCode ?? null;
    this.name = item.placeName ?? null;
    this.postalCode = item.postalCode ?? null;
    this.region = item.administrativeArea ?? null;
    this.street = item.roadName ?? null;
    this.streetNumber = item.premises ?? null;
    this.subregion = item.subAdministrativeArea ?? null;
    this.formattedAddress = item.descriptions?.join(' ') ?? null;
  }
}

function priority(options: Options): geo.LocationRequestPriority {
  const level = options?.accuracy ?? 3;
  if (level >= 4) return geo.LocationRequestPriority.ACCURACY;
  if (level <= 2) return geo.LocationRequestPriority.LOW_POWER;
  return geo.LocationRequestPriority.FIRST_FIX;
}

export class LocationModule extends ExpoModule {
  public name: string = 'ExpoLocation';
  private tasks: LocationTasks;
  private watches: Map<number, () => void> = new Map();
  constructor(context: ExpoModuleContext) {
    super(context);
    const permissions = new ExpoPermissions(context);
    this.tasks = new LocationTasks(context, permissions);
    this.methods.set('requestBackgroundPermissionsAsync', async () => {
      if (!permissions.check('ohos.permission.APPROXIMATELY_LOCATION').granted) {
        throw new ExpoError('ERR_LOCATION_UNAUTHORIZED', 'Grant foreground location before requesting background access');
      }
      if (!permissions.check('ohos.permission.LOCATION_IN_BACKGROUND').granted) {
        await abilityAccessCtrl.createAtManager().requestPermissionOnSetting(context.ability,
          ['ohos.permission.LOCATION_IN_BACKGROUND']);
      }
      return permissions.check('ohos.permission.LOCATION_IN_BACKGROUND');
    });
    this.methods.set('getMotionActivityPermissionsAsync', async () => permissions.check('ohos.permission.ACTIVITY_MOTION'));
    this.methods.set('requestMotionActivityPermissionsAsync', () => permissions.request(['ohos.permission.ACTIVITY_MOTION']));
    this.methods.set('watchMotionActivityImplAsync', async (args: Object[]): Promise<null> => {
      if (!permissions.check('ohos.permission.ACTIVITY_MOTION').granted) {
        throw new ExpoError('ERR_LOCATION_MOTION_UNAUTHORIZED', 'Motion activity permission is required');
      }
      const id = args[0] as number;
      this.remove(id);
      const watch = new MotionWatch(context, id);
      watch.start();
      this.watches.set(id, () => watch.stop());
      return null;
    });
    this.methods.set('startLocationUpdatesAsync', (args: Object[]) => {
      const options = args[1] as Options;
      const request: geo.LocationRequest = {
        priority: priority(options),
        timeInterval: Math.max(1, Math.ceil((options?.timeInterval ?? 1000) / 1000)),
        distanceInterval: Math.max(0, options?.distanceInterval ?? 0)
      };
      return this.tasks.start(args[0] as string, args[1] as Record<string, Object>, request, (loc: geo.Location) => new Fix(loc));
    });
    this.methods.set('stopLocationUpdatesAsync', (args: Object[]) => this.tasks.stop(args[0] as string, 'location'));
    this.methods.set('hasStartedLocationUpdatesAsync', async (args: Object[]) => this.tasks.has(args[0] as string, 'location'));
    this.methods.set('startGeofencingAsync', (args: Object[]) => {
      return this.tasks.fences(args[0] as string, args[1] as Record<string, Object>);
    });
    this.methods.set('stopGeofencingAsync', (args: Object[]) => this.tasks.stop(args[0] as string, 'geofencing'));
    this.methods.set('hasStartedGeofencingAsync', async (args: Object[]) => this.tasks.has(args[0] as string, 'geofencing'));
    this.methods.set('getForegroundPermissionsAsync', async () => permissions.check('ohos.permission.APPROXIMATELY_LOCATION'));
    this.methods.set('requestForegroundPermissionsAsync', () => {
      return permissions.request(['ohos.permission.APPROXIMATELY_LOCATION', 'ohos.permission.LOCATION']);
    });
    this.methods.set('getBackgroundPermissionsAsync', async () => permissions.check('ohos.permission.LOCATION_IN_BACKGROUND'));
    this.methods.set('getPermissionsAsync', async () => permissions.check('ohos.permission.APPROXIMATELY_LOCATION'));
    this.methods.set('requestPermissionsAsync', () => {
      return permissions.request(['ohos.permission.APPROXIMATELY_LOCATION', 'ohos.permission.LOCATION']);
    });
    this.methods.set('hasServicesEnabledAsync', async () => geo.isLocationEnabled());
    this.methods.set('getProviderStatusAsync', async (): Promise<Status> => {
      const result = new Status();
      result.backgroundModeEnabled = this.tasks.available();
      return result;
    });
    this.methods.set('getCurrentPositionAsync', async (args: Object[]): Promise<Fix> => {
      return new Fix(await geo.getCurrentLocation({priority: priority(args[0] as Options)}));
    });
    this.methods.set('getLastKnownPositionAsync', async (args: Object[]): Promise<Fix | null> => {
      const options = args[0] as Options;
      const last = geo.getLastLocation();
      if (!last || !last.timeStamp) return null;
      if (options?.maxAge !== undefined && Date.now() - last.timeStamp > options.maxAge) return null;
      if (options?.requiredAccuracy !== undefined && last.accuracy > options.requiredAccuracy) return null;
      return new Fix(last);
    });
    this.methods.set('watchPositionImplAsync', async (args: Object[]): Promise<null> => {
      const id = args[0] as number;
      this.remove(id);
      const options = args[1] as Options;
      const callback = (value: geo.Location): void => {
        this.sendEvent('Expo.locationChanged', new LocationUpdate(id, value));
      };
      const request: geo.LocationRequest = {
        priority: priority(options),
        timeInterval: Math.max(1, Math.ceil((options?.timeInterval ?? 1000) / 1000)),
        distanceInterval: options?.distanceInterval ?? 0
      };
      geo.on('locationChange', request, callback);
      this.watches.set(id, () => geo.off('locationChange', callback));
      return null;
    });
    this.methods.set('watchDeviceHeading', async (args: Object[]): Promise<null> => {
      const id = args[0] as number;
      this.remove(id);
      const callback = (value: sensor.OrientationResponse): void => {
        this.sendEvent('Expo.headingChanged', new HeadingUpdate(id, value));
      };
      sensor.on(sensor.SensorId.ORIENTATION, callback, { interval: 200000000 });
      this.watches.set(id, () => sensor.off(sensor.SensorId.ORIENTATION, callback));
      return null;
    });
    this.methods.set('removeWatchAsync', async (args: Object[]): Promise<null> => {
      this.remove(args[0] as number);
      return null;
    });
    this.methods.set('geocodeAsync', async (args: Object[]) => {
      const result = await geo.getAddressesFromLocationName({description: args[0] as string, maxItems: 1});
      return result.filter((item: geo.GeoAddress) => item.latitude !== undefined && item.longitude !== undefined);
    });
    this.methods.set('reverseGeocodeAsync', async (args: Object[]) => {
      const point = args[0] as geo.ReverseGeoCodeRequest;
      const result = await geo.getAddressesFromLocation({latitude: point.latitude, longitude: point.longitude, maxItems: 1});
      return result.map((item: geo.GeoAddress) => new Address(item));
    });
  }

  private remove(id: number): void {
    this.watches.get(id)?.();
    this.watches.delete(id);
  }

  public override destroy(): void {
    this.tasks.destroy();
    this.watches.forEach((stop: () => void) => stop());
    this.watches.clear();
  }
}
