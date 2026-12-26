import { wantAgent } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';
import { BusinessError } from '@kit.BasicServicesKit';
import { backgroundTaskManager as background } from '@kit.BackgroundTasksKit';
import { geoLocationManager as geo } from '@kit.LocationKit';
import { ExpoError, ExpoModuleContext, ExpoPermissions } from '@expo-rnoh/expo-modules-core';
import { TaskStore } from '@expo-rnoh/expo-task-manager';

interface RegionInput {
  identifier?: string;
  latitude: number;
  longitude: number;
  radius: number;
  notifyOnEnter?: boolean;
  notifyOnExit?: boolean;
}

class Region {
  public identifier: string;
  public latitude: number;
  public longitude: number;
  public radius: number;
  public notifyOnEnter: boolean;
  public notifyOnExit: boolean;
  public state: number = 0;
  constructor(input: RegionInput) {
    this.identifier = input.identifier ?? util.generateRandomUUID(true);
    this.latitude = input.latitude;
    this.longitude = input.longitude;
    this.radius = input.radius;
    this.notifyOnEnter = input.notifyOnEnter ?? true;
    this.notifyOnExit = input.notifyOnExit ?? true;
    if (!this.identifier || !Number.isFinite(this.latitude) || Math.abs(this.latitude) > 90 ||
      !Number.isFinite(this.longitude) || Math.abs(this.longitude) > 180 ||
      !Number.isFinite(this.radius) || this.radius <= 0 || (!this.notifyOnEnter && !this.notifyOnExit)) {
      throw new ExpoError('ERR_LOCATION_INVALID_REGION', 'Invalid geofence coordinates, radius or transition flags');
    }
  }
}

class FenceEvent {
  public region: Region;
  public eventType: number;
  constructor(region: Region, transition: geo.GeofenceTransition) {
    this.region = region;
    this.eventType = transition.transitionEvent === geo.GeofenceTransitionEvent.GEOFENCE_TRANSITION_EVENT_ENTER ? 1 : 2;
    this.region.state = this.eventType;
  }
}

class Batch {
  public locations: Object[];
  constructor(locations: Object[]) {
    this.locations = locations;
  }
}

class RegionOptions {
  public regions: Region[];
  constructor(regions: Region[]) { this.regions = regions; }
}

export class LocationTasks {
  private context: ExpoModuleContext;
  private store: TaskStore;
  private permissions: ExpoPermissions;
  private pending: Promise<void> = Promise.resolve();
  private continuousId?: number;
  private clients: number = 0;
  private closed: boolean = false;

  constructor(context: ExpoModuleContext, permissions: ExpoPermissions) {
    this.context = context;
    this.store = new TaskStore(context);
    this.permissions = permissions;
  }

  public available(): boolean {
    return canIUse('SystemCapability.Location.Location.Core') &&
      canIUse('SystemCapability.ResourceSchedule.BackgroundTaskManager.ContinuousTask');
  }

  public has(name: string, type: string): boolean {
    return this.store.get(name)?.taskType === type;
  }

  public async stop(name: string, type: string): Promise<null> {
    return this.store.remove(name, type);
  }

  private check(name: string, type: string): void {
    if (this.closed) throw new ExpoError('ERR_LOCATION_CLOSED', 'Location runtime has been disposed');
    const existing = this.store.get(name);
    if (existing && existing.taskType !== type) {
      throw new ExpoError('ERR_TASK_MANAGER_CONFLICT', 'Task name is already used for another purpose');
    }
    if (!this.permissions.check('ohos.permission.APPROXIMATELY_LOCATION').granted) {
      throw new ExpoError('ERR_LOCATION_UNAUTHORIZED', 'Foreground location permission is required');
    }
    if (!geo.isLocationEnabled()) throw new ExpoError('ERR_LOCATION_SERVICES_DISABLED', 'Location services disabled');
  }

  // Use the API 21 task ID to stop only our own notification. Audio and other
  // foreground tasks may share the same UIAbility.
  private async acquire(): Promise<void> {
    const op = this.pending.then(async () => {
      if (this.continuousId === undefined) {
        const ability = this.context.ability;
        const agent = await wantAgent.getWantAgent({
          wants: [{ bundleName: ability.applicationInfo.name, abilityName: ability.abilityInfo.name }],
          actionType: wantAgent.OperationType.START_ABILITY,
          requestCode: 5714,
          wantAgentFlags: [wantAgent.WantAgentFlags.UPDATE_PRESENT_FLAG]
        });
        const request = new background.ContinuousTaskRequest();
        request.backgroundTaskModes = [background.BackgroundTaskMode.MODE_LOCATION];
        request.backgroundTaskSubmodes = [background.BackgroundTaskSubmode.SUBMODE_NORMAL_NOTIFICATION];
        request.wantAgent = agent;
        try {
          const notification = await background.startBackgroundRunning(ability, request);
          this.continuousId = notification.continuousTaskId;
        } catch (error) {
          const err = error as BusinessError;
          if (err.code === 201 || err.code === 9800005) {
            throw new ExpoError(
              'ERR_LOCATION_BACKGROUND_UNAUTHORIZED',
              'Background location continuous task requires ohos.permission.KEEP_BACKGROUND_RUNNING and backgroundModes: ["location"] in module.json5'
            );
          }
          throw new ExpoError('ERR_LOCATION_UNAVAILABLE', err.message || 'Failed to start continuous location task');
        }
      }
      this.clients++;
    });
    this.pending = op.catch(() => {});
    await op;
  }

  private async release(): Promise<void> {
    const op = this.pending.then(async () => {
      this.clients = Math.max(0, this.clients - 1);
      if (this.clients === 0 && this.continuousId !== undefined) {
        await background.stopBackgroundRunning(this.context.ability, this.continuousId);
        this.continuousId = undefined;
      }
    });
    this.pending = op.catch(() => {});
    await op;
  }

  public async start(name: string, options: Record<string, Object>, request: geo.LocationRequest,
    convert: (value: geo.Location) => Object): Promise<null> {
    this.check(name, 'location');
    if (!this.available()) throw new ExpoError('ERR_LOCATION_UNAVAILABLE', 'No continuous location service');
    if (!options['foregroundService'] && !this.permissions.check('ohos.permission.LOCATION_IN_BACKGROUND').granted) {
      throw new ExpoError('ERR_LOCATION_BACKGROUND_UNAUTHORIZED', 'Grant background location or specify foregroundService');
    }
    for (const key of ['deferredUpdatesInterval','deferredUpdatesTimeout','deferredUpdatesDistance']) {
      const value = options[key] as number | undefined;
      if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 2147483647)) {
        throw new ExpoError('ERR_LOCATION_OPTIONS','Invalid ' + key);
      }
    }
    const interval = Math.max(0, (options['deferredUpdatesInterval'] as number) ?? 0);
    const distance = Math.max(0, (options['deferredUpdatesDistance'] as number) ?? 0);
    const timeout = Math.max(0, (options['deferredUpdatesTimeout'] as number) ?? 0);
    const pending: Object[] = [];
    let timer: number = -1;
    let meters: number = 0;
    let previous: geo.Location | undefined = undefined;
    let started: boolean = false;
    let disposed: boolean = false;
    const flush = (): void => {
      if (timer !== -1) clearTimeout(timer);
      timer = -1;
      meters = 0;
      if (pending.length && started && !this.closed) this.store.dispatch(name, new Batch(pending.splice(0)));
    };
    const listener = (value: geo.Location): void => {
      if (!started || this.closed) return;
      if (previous) {
        const rad = Math.PI / 180;
        const a = Math.sin((value.latitude - previous.latitude) * rad / 2) ** 2 +
          Math.cos(value.latitude * rad) * Math.cos(previous.latitude * rad) *
          Math.sin((value.longitude - previous.longitude) * rad / 2) ** 2;
        meters += 12742000 * Math.asin(Math.sqrt(Math.min(1, a)));
      }
      previous = value;
      pending.push(convert(value));
      if ((!distance && !interval) || (distance > 0 && meters >= distance) || pending.length >= 128) {
        flush();
      } else if (timer === -1 && (timeout > 0 || interval > 0)) {
        const delay = timeout && interval ? Math.min(timeout, interval) : timeout || interval;
        timer = setTimeout(flush, delay);
      }
    };
    const foreground = !!options['foregroundService'];
    if (foreground) await this.acquire();
    let listening = false;
    const cleanup = async (): Promise<void> => {
      if (disposed) return;
      started = false;
      if (timer !== -1) clearTimeout(timer);
      pending.splice(0);
      disposed = true;
      try {
        if (listening) {
          try {
            geo.off('locationChange', listener);
          } catch (_err) {
            // Ignore teardown errors when service/permission changed.
          }
        }
      } finally {
        if (foreground) await this.release();
      }
    };
    try {
      if (this.closed) throw new ExpoError('ERR_LOCATION_CLOSED', 'Location runtime has been disposed');
      geo.on('locationChange', request, listener);
      listening = true;
      await this.store.bind(name, 'location', options, cleanup);
      started = true;
    } catch (error) {
      await cleanup();
      throw error as Error;
    }
    return null;
  }

  public async fences(name: string, options: Record<string, Object>): Promise<null> {
    this.check(name, 'geofencing');
    if (!canIUse('SystemCapability.Location.Location.Geofence')) {
      throw new ExpoError('ERR_LOCATION_UNAVAILABLE', 'No GNSS geofence capability');
    }
    if (!this.permissions.check('ohos.permission.LOCATION').granted ||
      !this.permissions.check('ohos.permission.LOCATION_IN_BACKGROUND').granted) {
      throw new ExpoError('ERR_LOCATION_BACKGROUND_UNAUTHORIZED', 'Precise and background location permissions are required');
    }
    const input = options['regions'] as RegionInput[];
    if (!input || !input.length) throw new ExpoError('ERR_LOCATION_INVALID_REGION', 'Regions must not be empty');
    const regions = input.map((entry: RegionInput) => new Region(entry));
    const keys = new Set<string>();
    for (const region of regions) {
      if (keys.has(region.identifier)) throw new ExpoError('ERR_LOCATION_INVALID_REGION', 'Duplicate identifier');
      keys.add(region.identifier);
    }
    if (this.has(name, 'geofencing')) {
      await this.stop(name, 'geofencing');
    }
    if (this.closed) throw new ExpoError('ERR_LOCATION_CLOSED', 'Location runtime has been disposed');
    const ids: number[] = [];
    let active = false;
    let renewal: number = -1;
    const cleanup = async (): Promise<void> => {
      active = false;
      if (renewal !== -1) clearTimeout(renewal);
      let failure: Error | undefined = undefined;
      for (const id of ids.slice()) {
        try {
          await geo.removeGnssGeofence(id);
          ids.splice(ids.indexOf(id), 1);
        } catch (error) {
          failure = error as Error;
        }
      }
      if (failure) throw failure;
    };
    try {
      for (const region of regions) {
        const transitions: geo.GeofenceTransitionEvent[] = [];
        if (region.notifyOnEnter) transitions.push(geo.GeofenceTransitionEvent.GEOFENCE_TRANSITION_EVENT_ENTER);
        if (region.notifyOnExit) transitions.push(geo.GeofenceTransitionEvent.GEOFENCE_TRANSITION_EVENT_EXIT);
        const request: geo.GnssGeofenceRequest = {
          geofence: {latitude: region.latitude, longitude: region.longitude, radius: region.radius, expiration: 86400000},
          monitorTransitionEvents: transitions,
          geofenceTransitionCallback: (error: BusinessError, transition: geo.GeofenceTransition): void => {
            if (error) {
              console.warn('Geofence callback failed: ' + error.code);
            } else if (active && !this.closed && transition) {
              this.store.dispatch(name, new FenceEvent(region, transition));
            }
          }
        };
        try {
          ids.push(await geo.addGnssGeofence(request));
        } catch (error) {
          const err = error as BusinessError;
          if (err.code === 801) {
            throw new ExpoError('ERR_LOCATION_UNAVAILABLE', 'GNSS geofencing is not supported on this device');
          }
          if (err.code === 201) {
            throw new ExpoError('ERR_LOCATION_BACKGROUND_UNAUTHORIZED', 'Precise and background location permissions are required');
          }
          throw new ExpoError('ERR_LOCATION_GEOFENCE_FAILED', err.message || 'Failed to register GNSS geofence');
        }
        if (this.closed) throw new ExpoError('ERR_LOCATION_CLOSED', 'Location runtime has been disposed');
      }
      const values = JSON.parse(JSON.stringify(new RegionOptions(regions))) as Record<string, Object>;
      await this.store.bind(name, 'geofencing', values, cleanup);
      active = true;
      renewal = setTimeout(() => {
        if (!active || this.closed) return;
        this.fences(name, values).catch((error: Error) => {
          console.warn('Could not renew Expo geofence: ' + error.message);
          this.stop(name, 'geofencing').catch((err: Error) => console.warn(err.message));
        });
      }, 82800000);
    } catch (error) {
      await cleanup();
      throw error as Error;
    }
    return null;
  }

  public destroy(): void {
    this.closed = true;
    const tasks = this.store.list();
    for (const task of tasks) {
      if (task.taskType === 'location' || task.taskType === 'geofencing') {
        this.stop(task.taskName, task.taskType).catch((error: Error) => {
          console.warn('Failed to stop location task on destroy: ' + error.message);
        });
      }
    }
  }
}
