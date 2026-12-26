import { geoLocationManager as geo } from '@kit.LocationKit';
import { sensor } from '@kit.SensorServiceKit';
import { abilityAccessCtrl } from '@kit.AbilityKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { MotionWatch } from './MotionWatch';
import { LocationTasks } from './LocationTasks';
import {
  AsyncFunction,
  Events,
  ExpoError,
  ExpoModuleContext,
  ExpoPermission,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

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

class WatchError {
  public watchId: number;
  public reason: string;
  constructor(id: number, reason: string) {
    this.watchId = id;
    this.reason = reason;
  }
}

class Heading {
  public trueHeading: number = -1;
  public magHeading: number;
  public accuracy: number;
  constructor(value: sensor.OrientationResponse) {
    const normalized = ((value.alpha % 360) + 360) % 360;
    this.magHeading = normalized === 360 ? 0 : normalized;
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
  public locationServicesEnabled: boolean;
  public backgroundModeEnabled: boolean = false;
  constructor(enabled: boolean) {
    this.locationServicesEnabled = enabled;
  }
}

class GeocodedLocation {
  public latitude: number;
  public longitude: number;
  constructor(latitude: number, longitude: number) {
    this.latitude = latitude;
    this.longitude = longitude;
  }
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
    if (item.placeName && item.placeName.length > 0) {
      this.formattedAddress = item.placeName;
    } else {
      const parts: string[] = [];
      if (item.countryName) parts.push(item.countryName);
      if (item.administrativeArea) parts.push(item.administrativeArea);
      if (item.locality) parts.push(item.locality);
      if (item.subLocality) parts.push(item.subLocality);
      if (item.roadName) parts.push(item.roadName);
      if (item.premises) parts.push(item.premises);
      this.formattedAddress = parts.length > 0 ? parts.join(' ') : null;
    }
  }
}

function isLocationEnabledSafe(): boolean {
  try {
    return geo.isLocationEnabled();
  } catch (_error) {
    return false;
  }
}

function isGeocoderAvailableSafe(): boolean {
  try {
    return geo.isGeocoderAvailable();
  } catch (_error) {
    return false;
  }
}

function toLocationError(error: Object, fallbackCode: string, fallbackMessage: string): ExpoError {
  if (error instanceof ExpoError) {
    return error;
  }
  const err = error as BusinessError;
  const code = err.code;
  const message = err.message || fallbackMessage;
  if (code === 201) {
    return new ExpoError('ERR_LOCATION_UNAUTHORIZED', 'Location permission is required to do this operation');
  }
  if (code === 3301100) {
    return new ExpoError('ERR_LOCATION_SERVICES_DISABLED', 'Location services are disabled');
  }
  if (code === 801 || code === 3301000) {
    return new ExpoError('ERR_LOCATION_UNAVAILABLE', message);
  }
  if (code === 3301200) {
    return new ExpoError('ERR_LOCATION_UNAVAILABLE', 'Cannot obtain location: ' + message);
  }
  if (code === 3301300 || code === 3301400) {
    return new ExpoError('ERR_GEOCODING_FAILED', message);
  }
  if (code === 12100001) {
    return new ExpoError(
      'ERR_LOCATION_NO_PERMISSION_IN_MANIFEST',
      'Requested permission is not declared in module.json5: ' + message
    );
  }
  return new ExpoError(fallbackCode, message);
}

function priority(options: Options | undefined): geo.LocationRequestPriority {
  const level = options?.accuracy ?? 3;
  if (level >= 4) return geo.LocationRequestPriority.ACCURACY;
  if (level <= 2) return geo.LocationRequestPriority.LOW_POWER;
  return geo.LocationRequestPriority.FIRST_FIX;
}

export class LocationModule extends Module {
  private permissions: ExpoPermissions;
  private tasks: LocationTasks;
  private watches: Map<number, () => void> = new Map();
  private backgroundAsked: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.permissions = new ExpoPermissions(context);
    this.tasks = new LocationTasks(context, this.permissions);
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoLocation');
      Events(
        'Expo.locationChanged',
        'Expo.locationError',
        'Expo.headingChanged',
        'Expo.motionActivityChanged'
      );
      AsyncFunction('requestBackgroundPermissionsAsync', async () => {
        if (!this.permissions.check('ohos.permission.APPROXIMATELY_LOCATION').granted) {
          throw new ExpoError('ERR_LOCATION_UNAUTHORIZED', 'Grant foreground location before requesting background access');
        }
        if (!this.permissions.check('ohos.permission.LOCATION_IN_BACKGROUND').granted) {
          try {
            await abilityAccessCtrl.createAtManager().requestPermissionOnSetting(this.appContext.ability,
              ['ohos.permission.LOCATION_IN_BACKGROUND']);
          } catch (error) {
            const err = error as BusinessError;
            if (err.code !== 12100011) {
              throw toLocationError(error as Object, 'ERR_LOCATION_BACKGROUND_PERMISSION', 'Failed to request background location permission');
            }
          }
          this.backgroundAsked = true;
          const checked = this.permissions.check('ohos.permission.LOCATION_IN_BACKGROUND');
          return new ExpoPermission(checked.granted, true, true);
        }
        return this.permissions.check('ohos.permission.LOCATION_IN_BACKGROUND');
      });
      AsyncFunction('getMotionActivityPermissionsAsync', async () => this.permissions.check('ohos.permission.ACTIVITY_MOTION'));
      AsyncFunction('requestMotionActivityPermissionsAsync', () => this.permissions.request(['ohos.permission.ACTIVITY_MOTION']));
      AsyncFunction('watchMotionActivityImplAsync', async (args: Object[]): Promise<null> => {
        if (!this.permissions.check('ohos.permission.ACTIVITY_MOTION').granted) {
          throw new ExpoError('ERR_LOCATION_MOTION_UNAUTHORIZED', 'Motion activity permission is required');
        }
        const id = args[0] as number;
        this.remove(id);
        const watch = new MotionWatch(this.appContext, id);
        watch.start();
        this.watches.set(id, () => watch.stop());
        return null;
      });
      AsyncFunction('startLocationUpdatesAsync', (args: Object[]) => {
        const options = (args.length > 1 ? args[1] : undefined) as Options | undefined;
        const request: geo.LocationRequest = {
          priority: priority(options),
          scenario: geo.LocationRequestScenario.UNSET,
          timeInterval: Math.max(1, Math.ceil((options?.timeInterval ?? 1000) / 1000)),
          distanceInterval: Math.max(0, options?.distanceInterval ?? 0),
          maxAccuracy: 0
        };
        const rawOptions = (args.length > 1 && args[1] ? args[1] : {}) as Record<string, Object>;
        return this.tasks.start(args[0] as string, rawOptions, request, (loc: geo.Location) => new Fix(loc));
      });
      AsyncFunction('stopLocationUpdatesAsync', (args: Object[]) => this.tasks.stop(args[0] as string, 'location'));
      AsyncFunction('hasStartedLocationUpdatesAsync', async (args: Object[]) => this.tasks.has(args[0] as string, 'location'));
      AsyncFunction('startGeofencingAsync', (args: Object[]) => {
        return this.tasks.fences(args[0] as string, args[1] as Record<string, Object>);
      });
      AsyncFunction('stopGeofencingAsync', (args: Object[]) => this.tasks.stop(args[0] as string, 'geofencing'));
      AsyncFunction('hasStartedGeofencingAsync', async (args: Object[]) => this.tasks.has(args[0] as string, 'geofencing'));
      AsyncFunction('getForegroundPermissionsAsync', async () => this.permissions.check('ohos.permission.APPROXIMATELY_LOCATION'));
      AsyncFunction('requestForegroundPermissionsAsync', () => this.requestForegroundLocation());
      AsyncFunction('getBackgroundPermissionsAsync', async () => {
        const checked = this.permissions.check('ohos.permission.LOCATION_IN_BACKGROUND');
        return checked.granted
          ? checked
          : new ExpoPermission(false, true, this.backgroundAsked || checked.status === 'denied');
      });
      AsyncFunction('getPermissionsAsync', async () => this.permissions.check('ohos.permission.APPROXIMATELY_LOCATION'));
      AsyncFunction('requestPermissionsAsync', () => this.requestForegroundLocation());
      AsyncFunction('hasServicesEnabledAsync', async () => isLocationEnabledSafe());
      AsyncFunction('getProviderStatusAsync', async (): Promise<Status> => {
        const result = new Status(isLocationEnabledSafe());
        result.backgroundModeEnabled = this.tasks.available();
        return result;
      });
      AsyncFunction('getCurrentPositionAsync', async (args: Object[]): Promise<Fix> => {
        if (!this.permissions.check('ohos.permission.APPROXIMATELY_LOCATION').granted) {
          throw new ExpoError('ERR_LOCATION_UNAUTHORIZED', 'Location permission is required to do this operation');
        }
        if (!isLocationEnabledSafe()) {
          throw new ExpoError('ERR_LOCATION_SERVICES_DISABLED', 'Location services are disabled');
        }
        const options = (args.length > 0 ? args[0] : undefined) as Options | undefined;
        const request: geo.CurrentLocationRequest = {
          priority: priority(options),
          scenario: geo.LocationRequestScenario.UNSET,
          maxAccuracy: 0,
          timeoutMs: 30000
        };
        try {
          return new Fix(await geo.getCurrentLocation(request));
        } catch (error) {
          throw toLocationError(error as Object, 'ERR_LOCATION_UNAVAILABLE', 'Cannot obtain current location');
        }
      });
      AsyncFunction('getLastKnownPositionAsync', async (args: Object[]): Promise<Fix | null> => {
        if (!this.permissions.check('ohos.permission.APPROXIMATELY_LOCATION').granted) {
          throw new ExpoError('ERR_LOCATION_UNAUTHORIZED', 'Location permission is required to do this operation');
        }
        const options = (args.length > 0 ? args[0] : undefined) as Options | undefined;
        let last: geo.Location;
        try {
          last = geo.getLastLocation();
        } catch (error) {
          const err = error as BusinessError;
          if (err.code === 3301200) {
            return null;
          }
          throw toLocationError(error as Object, 'ERR_LOCATION_UNAVAILABLE', 'Cannot obtain last known location');
        }
        if (!last || !last.timeStamp) return null;
        if (options?.maxAge !== undefined && Date.now() - last.timeStamp > options.maxAge) return null;
        if (options?.requiredAccuracy !== undefined && last.accuracy > options.requiredAccuracy) return null;
        return new Fix(last);
      });
      AsyncFunction('watchPositionImplAsync', async (args: Object[]): Promise<null> => {
        if (!this.permissions.check('ohos.permission.APPROXIMATELY_LOCATION').granted) {
          throw new ExpoError('ERR_LOCATION_UNAUTHORIZED', 'Location permission is required to do this operation');
        }
        if (!isLocationEnabledSafe()) {
          throw new ExpoError('ERR_LOCATION_SERVICES_DISABLED', 'Location services are disabled');
        }
        const id = args[0] as number;
        this.remove(id);
        const options = (args.length > 1 ? args[1] : undefined) as Options | undefined;
        const callback = (value: geo.Location): void => {
          this.sendEvent('Expo.locationChanged', new LocationUpdate(id, value));
        };
        const errorCallback = (errCode: geo.LocationError): void => {
          this.sendEvent('Expo.locationError', new WatchError(id, 'Location error code: ' + String(errCode)));
        };
        const request: geo.LocationRequest = {
          priority: priority(options),
          scenario: geo.LocationRequestScenario.UNSET,
          timeInterval: Math.max(1, Math.ceil((options?.timeInterval ?? 1000) / 1000)),
          distanceInterval: Math.max(0, options?.distanceInterval ?? 0),
          maxAccuracy: 0
        };
        let errorSubscribed = false;
        try {
          geo.on('locationChange', request, callback);
          try {
            geo.on('locationError', errorCallback);
            errorSubscribed = true;
          } catch (_err) {
            errorSubscribed = false;
          }
        } catch (error) {
          throw toLocationError(error as Object, 'ERR_LOCATION_UNAVAILABLE', 'Failed to watch location');
        }
        this.watches.set(id, () => {
          try {
            geo.off('locationChange', callback);
          } catch (_err) {
            // Ignore teardown errors when service/permission changed.
          }
          if (errorSubscribed) {
            try {
              geo.off('locationError', errorCallback);
            } catch (_err) {
              // Ignore teardown errors.
            }
          }
        });
        return null;
      });
      AsyncFunction('watchDeviceHeading', async (args: Object[]): Promise<null> => {
        const id = args[0] as number;
        this.remove(id);
        const callback = (value: sensor.OrientationResponse): void => {
          this.sendEvent('Expo.headingChanged', new HeadingUpdate(id, value));
        };
        try {
          sensor.on(sensor.SensorId.ORIENTATION, callback, { interval: 200000000 });
        } catch (error) {
          throw toLocationError(error as Object, 'ERR_LOCATION_HEADING_UNAVAILABLE', 'Heading updates not available');
        }
        this.watches.set(id, () => {
          try {
            sensor.off(sensor.SensorId.ORIENTATION, callback);
          } catch (_err) {
            // Ignore teardown errors.
          }
        });
        return null;
      });
      AsyncFunction('removeWatchAsync', async (args: Object[]): Promise<null> => {
        this.remove(args[0] as number);
        return null;
      });
      AsyncFunction('geocodeAsync', async (args: Object[]): Promise<GeocodedLocation[]> => {
        const address = (args.length > 0 ? (args[0] as string) : '').trim();
        if (!address) {
          return [];
        }
        if (!isGeocoderAvailableSafe()) {
          throw new ExpoError('ERR_NO_GEOCODER', 'Geocoder service is not available on this device');
        }
        const request: geo.GeoCodeRequest = { description: address, maxItems: 5 };
        try {
          const result = await geo.getAddressesFromLocationName(request);
          const mapped: GeocodedLocation[] = [];
          for (const item of result) {
            if (item.latitude !== undefined && item.longitude !== undefined) {
              mapped.push(new GeocodedLocation(item.latitude, item.longitude));
            }
          }
          return mapped;
        } catch (error) {
          throw toLocationError(error as Object, 'ERR_GEOCODING_FAILED', 'Error while geocoding an address');
        }
      });
      AsyncFunction('reverseGeocodeAsync', async (args: Object[]): Promise<Address[]> => {
        const point = args[0] as geo.ReverseGeoCodeRequest;
        if (!Number.isFinite(point.latitude) || Math.abs(point.latitude) > 90 ||
          !Number.isFinite(point.longitude) || Math.abs(point.longitude) > 180) {
          throw new ExpoError('ERR_GEOCODING_FAILED', 'Invalid latitude or longitude for reverse geocoding');
        }
        if (!isGeocoderAvailableSafe()) {
          throw new ExpoError('ERR_NO_GEOCODER', 'Geocoder service is not available on this device');
        }
        const request: geo.ReverseGeoCodeRequest = {
          latitude: point.latitude,
          longitude: point.longitude,
          maxItems: 5
        };
        try {
          const result = await geo.getAddressesFromLocation(request);
          return result.map((item: geo.GeoAddress) => new Address(item));
        } catch (error) {
          throw toLocationError(error as Object, 'ERR_GEOCODING_FAILED', 'Error while reverse geocoding a location');
        }
      });
      OnDestroy(() => {
        this.tasks.destroy();
        const stops = Array.from(this.watches.values());
        this.watches.clear();
        for (const stop of stops) {
          try {
            stop();
          } catch (_error) {
            // Ignore teardown errors.
          }
        }
      });
    });
  }

  private async requestForegroundLocation(): Promise<ExpoPermission> {
    await this.permissions.request(['ohos.permission.APPROXIMATELY_LOCATION', 'ohos.permission.LOCATION']);
    return this.permissions.check('ohos.permission.APPROXIMATELY_LOCATION');
  }

  private remove(id: number): void {
    const stop = this.watches.get(id);
    this.watches.delete(id);
    if (stop) {
      try {
        stop();
      } catch (_error) {
        // Ignore teardown errors.
      }
    }
  }
}
