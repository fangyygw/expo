import { settings } from '@kit.BasicServicesKit';
import { connection } from '@kit.NetworkKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class NetworkState {
  public type: string = 'NONE';
  public isConnected: boolean = false;
  public isInternetReachable: boolean = false;
}

function networkState(): NetworkState {
  const result = new NetworkState();
  if (!connection.hasDefaultNetSync()) {
    return result;
  }
  const capabilities = connection.getNetCapabilitiesSync(connection.getDefaultNetSync());
  result.isConnected = true;
  result.isInternetReachable = capabilities.networkCap?.includes(connection.NetCap.NET_CAPABILITY_VALIDATED) ?? false;
  const types = capabilities.bearerTypes;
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
  return result;
}

export class NetworkModule extends ExpoModule {
  public name: string = 'ExpoNetwork';
  private monitor: connection.NetConnection | undefined = undefined;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('isAirplaneModeEnabledAsync', async (): Promise<boolean> => {
      const flag = await settings.getValue(context.ability, settings.general.AIRPLANE_MODE_STATUS);
      return flag === '1';
    });
    this.methods.set('getNetworkStateAsync', async (): Promise<NetworkState> => networkState());
    this.methods.set('getIpAddressAsync', async (): Promise<string> => {
      if (await connection.hasDefaultNet()) {
        const net = await connection.getDefaultNet();
        const properties = await connection.getConnectionProperties(net);
        for (const link of properties.linkAddresses) {
          if (link.address.address.includes('.')) {
            return link.address.address;
          }
        }
      }
      return '0.0.0.0';
    });
  }

  public override observe(event: string, active: boolean): void {
    if (!active) {
      this.destroy();
      return;
    }
    if (this.monitor || event !== 'onNetworkStateChanged') {
      return;
    }
    const net = connection.createNetConnection();
    this.monitor = net;
    const update = (): void => {
      if (this.monitor !== net) {
        return;
      }
      try {
        this.sendEvent(event, networkState());
      } catch (error) {
        console.warn((error as Error).message);
      }
    };
    net.on('netAvailable', update);
    net.on('netLost', update);
    net.on('netCapabilitiesChange', update);
    net.register((error) => {
      if (error && this.monitor === net) {
        this.monitor = undefined;
        console.warn(error.message);
      }
    });
  }

  public override destroy(): void {
    const net = this.monitor;
    this.monitor = undefined;
    net?.unregister(() => {});
  }
}
