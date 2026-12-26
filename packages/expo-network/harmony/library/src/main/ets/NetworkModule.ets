import { BusinessError } from '@kit.BasicServicesKit';
import { connection } from '@kit.NetworkKit';
import {
  AsyncFunction,
  Events,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
} from '@expo-rnoh/expo-modules-core';

const NETWORK_STATE_EVENT_NAME = 'onNetworkStateChanged';
const ERR_PERMISSION_DENIED = 201;

class NetworkState {
  public type: string = 'NONE';
  public isConnected: boolean = false;
  public isInternetReachable: boolean = false;
}

function buildNetworkStateFromCapabilities(
  capabilities: connection.NetCapabilities | undefined
): NetworkState {
  const result = new NetworkState();
  if (!capabilities) {
    return result;
  }

  const types: connection.NetBearType[] = capabilities.bearerTypes ?? [];
  if (types.includes(connection.NetBearType.BEARER_VPN)) {
    result.type = 'VPN';
  } else if (types.includes(connection.NetBearType.BEARER_WIFI)) {
    result.type = 'WIFI';
  } else if (types.includes(connection.NetBearType.BEARER_CELLULAR)) {
    result.type = 'CELLULAR';
  } else if (types.includes(connection.NetBearType.BEARER_ETHERNET)) {
    result.type = 'ETHERNET';
  } else if (types.includes(connection.NetBearType.BEARER_BLUETOOTH)) {
    result.type = 'BLUETOOTH';
  } else {
    result.type = 'UNKNOWN';
  }

  result.isConnected = result.type !== 'NONE' && result.type !== 'UNKNOWN';

  const caps: connection.NetCap[] = capabilities.networkCap ?? [];
  const hasInternet = caps.includes(connection.NetCap.NET_CAPABILITY_INTERNET);
  const hasValidated = caps.includes(connection.NetCap.NET_CAPABILITY_VALIDATED);
  const isPortal = caps.includes(connection.NetCap.NET_CAPABILITY_PORTAL);
  result.isInternetReachable = result.isConnected && hasInternet && hasValidated && !isPortal;

  return result;
}

function queryActiveVpnState(): NetworkState | undefined {
  try {
    const nets: connection.NetHandle[] = connection.getAllNetsSync();
    for (let i = 0; i < nets.length; i++) {
      const handle: connection.NetHandle = nets[i];
      if (!handle || handle.netId === 0) {
        continue;
      }
      try {
        const capabilities: connection.NetCapabilities = connection.getNetCapabilitiesSync(handle);
        const bearerTypes: connection.NetBearType[] = capabilities?.bearerTypes ?? [];
        if (bearerTypes.includes(connection.NetBearType.BEARER_VPN)) {
          return buildNetworkStateFromCapabilities(capabilities);
        }
      } catch (capError) {
        const capErr = capError as BusinessError;
        console.warn(
          `ExpoNetwork getNetCapabilitiesSync failed for netId ${handle.netId} (code ${capErr.code}): ${capErr.message}`
        );
      }
    }
  } catch (error) {
    const err = error as BusinessError;
    console.warn(`ExpoNetwork queryActiveVpnState failed (code ${err.code}): ${err.message}`);
  }
  return undefined;
}

function queryNetworkState(): NetworkState {
  const fallback = new NetworkState();
  try {
    if (!connection.hasDefaultNetSync()) {
      const vpnState = queryActiveVpnState();
      if (vpnState) {
        return vpnState;
      }
      return fallback;
    }
    const net = connection.getDefaultNetSync();
    if (!net || net.netId === 0) {
      const vpnState = queryActiveVpnState();
      if (vpnState) {
        return vpnState;
      }
      return fallback;
    }
    const capabilities = connection.getNetCapabilitiesSync(net);
    return buildNetworkStateFromCapabilities(capabilities);
  } catch (error) {
    const err = error as BusinessError;
    console.warn(`ExpoNetwork queryNetworkState failed (code ${err.code}): ${err.message}`);
    fallback.type = 'UNKNOWN';
    return fallback;
  }
}

function isValidIpv4(address: string): boolean {
  if (address.length === 0 || address.includes(':')) {
    return false;
  }
  const parts = address.split('.');
  if (parts.length !== 4) {
    return false;
  }
  for (let i = 0; i < parts.length; i++) {
    const segment = parts[i];
    if (segment.length === 0 || segment.length > 3) {
      return false;
    }
    for (let j = 0; j < segment.length; j++) {
      const code = segment.charCodeAt(j);
      if (code < 48 || code > 57) {
        return false;
      }
    }
    const num = Number.parseInt(segment, 10);
    if (Number.isNaN(num) || num < 0 || num > 255) {
      return false;
    }
  }
  return true;
}

async function queryIpAddress(): Promise<string> {
  try {
    if (!(await connection.hasDefaultNet())) {
      return '0.0.0.0';
    }
    const net = await connection.getDefaultNet();
    if (!net || net.netId === 0) {
      return '0.0.0.0';
    }
    const properties = await connection.getConnectionProperties(net);
    const links: connection.LinkAddress[] = properties?.linkAddresses ?? [];
    let loopbackFallback = '';
    for (let i = 0; i < links.length; i++) {
      const netAddress = links[i]?.address;
      if (!netAddress || netAddress.family === 2) {
        continue;
      }
      const addr = netAddress.address;
      if (typeof addr !== 'string' || !isValidIpv4(addr)) {
        continue;
      }
      if (!addr.startsWith('127.')) {
        return addr;
      }
      if (loopbackFallback.length === 0) {
        loopbackFallback = addr;
      }
    }
    return loopbackFallback.length > 0 ? loopbackFallback : '0.0.0.0';
  } catch (error) {
    const err = error as BusinessError;
    if (err.code === ERR_PERMISSION_DENIED) {
      throw new ExpoError(
        'ERR_NETWORK_PERMISSION_DENIED',
        'Missing ohos.permission.GET_NETWORK_INFO permission'
      );
    }
    console.warn(`ExpoNetwork getIpAddressAsync failed (code ${err.code}): ${err.message}`);
    return '0.0.0.0';
  }
}

export class NetworkModule extends Module {
  private monitor: connection.NetConnection | undefined = undefined;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNetwork');
      Events(NETWORK_STATE_EVENT_NAME);
      // isAirplaneModeEnabledAsync is Android-only (@platform android); HarmonyOS does not expose
      // a supported third-party API for airplane mode status (settings.general.AIRPLANE_MODE_STATUS
      // is deprecated since API 21 and unsupported). Leaving it unregistered matches iOS so JS throws
      // UnavailabilityError('expo-network', 'isAirplaneModeEnabledAsync').
      AsyncFunction('getNetworkStateAsync', async (): Promise<NetworkState> => queryNetworkState());
      AsyncFunction('getIpAddressAsync', async (): Promise<string> => await queryIpAddress());
      OnStartObserving(NETWORK_STATE_EVENT_NAME, () => {
        if (this.monitor) {
          return;
        }

        const net = connection.createNetConnection();
        this.monitor = net;

        const emitState = (state: NetworkState): void => {
          if (this.monitor !== net) {
            return;
          }
          try {
            this.sendEvent(NETWORK_STATE_EVENT_NAME, state);
          } catch (error) {
            console.warn((error as Error).message);
          }
        };

        net.on('netAvailable', (_handle: connection.NetHandle) => {
          emitState(queryNetworkState());
        });

        net.on('netCapabilitiesChange', (info: connection.NetCapabilityInfo) => {
          if (this.monitor !== net) {
            return;
          }
          try {
            if (connection.hasDefaultNetSync()) {
              const current = connection.getDefaultNetSync();
              if (current && current.netId === info.netHandle.netId) {
                emitState(buildNetworkStateFromCapabilities(info.netCap));
                return;
              }
            }
          } catch (_) {
            // Fall through to queryNetworkState().
          }
          emitState(queryNetworkState());
        });

        net.on('netLost', (lostHandle: connection.NetHandle) => {
          if (this.monitor !== net) {
            return;
          }
          let hasReplacementNet = false;
          try {
            if (connection.hasDefaultNetSync()) {
              const current = connection.getDefaultNetSync();
              if (current && current.netId !== 0 && current.netId !== lostHandle.netId) {
                hasReplacementNet = true;
              }
            }
          } catch (_) {
            hasReplacementNet = false;
          }
          if (hasReplacementNet) {
            emitState(queryNetworkState());
          } else {
            emitState(new NetworkState());
          }
        });

        net.on('netUnavailable', () => {
          if (this.monitor !== net) {
            return;
          }
          try {
            if (!connection.hasDefaultNetSync()) {
              emitState(new NetworkState());
            }
          } catch (_) {
            emitState(new NetworkState());
          }
        });

        net.register((error: BusinessError) => {
          if (this.monitor !== net) {
            if (!error) {
              try {
                net.unregister(() => {});
              } catch (_e) {
                // Already unregistered or torn down.
              }
            }
            return;
          }
          if (error) {
            this.monitor = undefined;
            console.warn(`ExpoNetwork register failed (code ${error.code}): ${error.message}`);
          }
        });
      });
      OnStopObserving(NETWORK_STATE_EVENT_NAME, () => {
        this.stopMonitoring();
      });
      OnDestroy(() => {
        this.stopMonitoring();
      });
    });
  }

  private stopMonitoring(): void {
    const net = this.monitor;
    this.monitor = undefined;
    if (net) {
      try {
        net.unregister(() => {});
      } catch (error) {
        console.warn(`ExpoNetwork unregister failed: ${(error as BusinessError).message}`);
      }
    }
  }
}
