import { data, radio, sim } from '@kit.TelephonyKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { ExpoPermission } from '@expo-rnoh/expo-modules-core';

async function slot(): Promise<number> {
  if (!canIUse('SystemCapability.Telephony.CoreService')) return -1;
  const id = await data.getDefaultCellularDataSlotId();
  return id >= 0 ? id : await sim.getDefaultVoiceSlotId();
}

async function operator(): Promise<string> {
  const id = await slot();
  return id < 0 ? '' : sim.getSimOperatorNumeric(id);
}

export class CellularModule extends ExpoModule {
  public name: string = 'ExpoCellular';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('getCellularGenerationAsync', async (): Promise<number> => {
      const id = await slot();
      if (id < 0) return 0;
      let generation = 0;
      const signals = await radio.getSignalInformation(id);
      for (const item of signals) {
        switch (item.signalType) {
          case radio.NetworkType.NETWORK_TYPE_NR: return 4;
          case radio.NetworkType.NETWORK_TYPE_LTE: generation = Math.max(generation, 3); break;
          case radio.NetworkType.NETWORK_TYPE_WCDMA:
          case radio.NetworkType.NETWORK_TYPE_TDSCDMA: generation = Math.max(generation, 2); break;
          case radio.NetworkType.NETWORK_TYPE_GSM:
          case radio.NetworkType.NETWORK_TYPE_CDMA: generation = Math.max(generation, 1); break;
        }
      }
      return generation;
    });
    this.methods.set('getIsoCountryCodeAsync', async (): Promise<string | null> => {
      const id = await slot();
      return id < 0 ? null : (await sim.getISOCountryCodeForSim(id)) || null;
    });
    this.methods.set('getCarrierNameAsync', async (): Promise<string | null> => {
      const id = await slot();
      return id < 0 ? null : (await sim.getOpName(id)) || null;
    });
    this.methods.set('getMobileCountryCodeAsync', async () => (await operator()).slice(0, 3) || null);
    this.methods.set('getMobileNetworkCodeAsync', async () => (await operator()).slice(3) || null);
    this.methods.set('getPermissionsAsync', async () => new ExpoPermission(true, false));
    this.methods.set('requestPermissionsAsync', async () => new ExpoPermission(true, false));
  }
}
