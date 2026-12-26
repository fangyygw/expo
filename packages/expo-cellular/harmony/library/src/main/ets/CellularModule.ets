import { data, radio, sim } from '@kit.TelephonyKit';
import {
  AsyncFunction,
  ExpoPermission,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

async function hasActiveSim(slotId: number): Promise<boolean> {
  if (slotId < 0) {
    return false;
  }
  try {
    return await sim.hasSimCard(slotId);
  } catch (_error) {
    return false;
  }
}

async function isSimReady(slotId: number): Promise<boolean> {
  if (!(await hasActiveSim(slotId))) {
    return false;
  }
  try {
    const state = await sim.getSimState(slotId);
    return state === sim.SimState.SIM_STATE_READY || state === sim.SimState.SIM_STATE_LOADED;
  } catch (_error) {
    return false;
  }
}

async function resolveSlot(): Promise<number> {
  if (!canIUse('SystemCapability.Telephony.CoreService')) {
    return -1;
  }
  if (canIUse('SystemCapability.Telephony.CellularData')) {
    try {
      const dataSlot = await data.getDefaultCellularDataSlotId();
      if (dataSlot >= 0 && (await hasActiveSim(dataSlot))) {
        return dataSlot;
      }
    } catch (_error) {
      // Fall through to voice slot / active slot discovery when cellular data is unavailable.
    }
  }
  try {
    const voiceSlot = await sim.getDefaultVoiceSlotId();
    if (voiceSlot >= 0 && (await hasActiveSim(voiceSlot))) {
      return voiceSlot;
    }
  } catch (_error) {
    // Fall through to probing slots.
  }
  try {
    const maxSlots = sim.getMaxSimCount();
    for (let i = 0; i < maxSlots; i++) {
      if (await hasActiveSim(i)) {
        try {
          if (await sim.isSimActive(i)) {
            return i;
          }
        } catch (_error) {
          return i;
        }
      }
    }
  } catch (_error) {
    return -1;
  }
  return -1;
}

async function resolveReadySlot(): Promise<number> {
  const id = await resolveSlot();
  if (id < 0) {
    return -1;
  }
  return (await isSimReady(id)) ? id : -1;
}

async function readOperatorNumeric(): Promise<string> {
  const id = await resolveReadySlot();
  if (id < 0) {
    return '';
  }
  try {
    const value = await sim.getSimOperatorNumeric(id);
    return value ? value.trim() : '';
  } catch (_error) {
    return '';
  }
}

export class CellularModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoCellular');
      AsyncFunction('getCellularGenerationAsync', async (): Promise<number> => {
        const id = await resolveSlot();
        if (id < 0) {
          return 0;
        }
        try {
          let generation = 0;
          const signals = await radio.getSignalInformation(id);
          for (const item of signals) {
            switch (item.signalType) {
              case radio.NetworkType.NETWORK_TYPE_NR:
                return 4;
              case radio.NetworkType.NETWORK_TYPE_LTE:
                generation = Math.max(generation, 3);
                break;
              case radio.NetworkType.NETWORK_TYPE_WCDMA:
              case radio.NetworkType.NETWORK_TYPE_TDSCDMA:
                generation = Math.max(generation, 2);
                break;
              case radio.NetworkType.NETWORK_TYPE_GSM:
              case radio.NetworkType.NETWORK_TYPE_CDMA:
                generation = Math.max(generation, 1);
                break;
              default:
                break;
            }
          }
          return generation;
        } catch (_error) {
          return 0;
        }
      });
      // Deprecated Android SIP VoIP API; return null on HarmonyOS consistent with iOS/Web.
      AsyncFunction('allowsVoipAsync', async (): Promise<null> => null);
      AsyncFunction('getIsoCountryCodeAsync', async (): Promise<string | null> => {
        const id = await resolveReadySlot();
        if (id < 0) {
          return null;
        }
        try {
          const code = (await sim.getISOCountryCodeForSim(id)).trim();
          return code.length > 0 ? code : null;
        } catch (_error) {
          return null;
        }
      });
      AsyncFunction('getCarrierNameAsync', async (): Promise<string | null> => {
        const id = await resolveReadySlot();
        if (id < 0) {
          return null;
        }
        try {
          const opName = (await sim.getOpName(id)).trim();
          if (opName.length > 0) {
            return opName;
          }
        } catch (_error) {
          // Try SPN fallback below.
        }
        try {
          const spn = (await sim.getSimSpn(id)).trim();
          if (spn.length > 0) {
            return spn;
          }
        } catch (_error) {
          // Try radio operator name fallback below.
        }
        try {
          const radioName = (await radio.getOperatorName(id)).trim();
          return radioName.length > 0 ? radioName : null;
        } catch (_error) {
          return null;
        }
      });
      AsyncFunction('getMobileCountryCodeAsync', async (): Promise<string | null> => {
        const numeric = await readOperatorNumeric();
        return numeric.length >= 5 ? numeric.slice(0, 3) : null;
      });
      AsyncFunction('getMobileNetworkCodeAsync', async (): Promise<string | null> => {
        const numeric = await readOperatorNumeric();
        return numeric.length >= 5 ? numeric.slice(3) : null;
      });
      AsyncFunction('getPermissionsAsync', async (): Promise<ExpoPermission> => new ExpoPermission(true, false));
      AsyncFunction('requestPermissionsAsync', async (): Promise<ExpoPermission> => new ExpoPermission(true, false));
    });
  }
}
