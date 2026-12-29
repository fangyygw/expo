import { data, radio, sim } from '@kit.TelephonyKit';
import {
  AsyncFunction,
  ExpoPermission,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

function cleanString(value: string | null | undefined): string {
  return value ? value.trim() : '';
}

function isValidPlmnNumeric(value: string): boolean {
  if (value.length !== 5 && value.length !== 6) {
    return false;
  }
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 48 || code > 57) {
      return false;
    }
  }
  return true;
}

function mapRadioTechnology(tech: radio.RadioTechnology): number {
  switch (tech) {
    case radio.RadioTechnology.RADIO_TECHNOLOGY_NR:
      return 4;
    case radio.RadioTechnology.RADIO_TECHNOLOGY_LTE:
    case radio.RadioTechnology.RADIO_TECHNOLOGY_LTE_CA:
      return 3;
    case radio.RadioTechnology.RADIO_TECHNOLOGY_WCDMA:
    case radio.RadioTechnology.RADIO_TECHNOLOGY_HSPA:
    case radio.RadioTechnology.RADIO_TECHNOLOGY_HSPAP:
    case radio.RadioTechnology.RADIO_TECHNOLOGY_TD_SCDMA:
    case radio.RadioTechnology.RADIO_TECHNOLOGY_EVDO:
    case radio.RadioTechnology.RADIO_TECHNOLOGY_EHRPD:
      return 2;
    case radio.RadioTechnology.RADIO_TECHNOLOGY_GSM:
    case radio.RadioTechnology.RADIO_TECHNOLOGY_1XRTT:
      return 1;
    case radio.RadioTechnology.RADIO_TECHNOLOGY_UNKNOWN:
    case radio.RadioTechnology.RADIO_TECHNOLOGY_IWLAN:
    default:
      return 0;
  }
}

async function hasActiveSim(slotId: number): Promise<boolean> {
  if (slotId < 0) {
    return false;
  }
  try {
    if (!(await sim.hasSimCard(slotId))) {
      return false;
    }
  } catch (_error) {
    return false;
  }
  try {
    return await sim.isSimActive(slotId);
  } catch (_error) {
    return true;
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
        return i;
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
    return cleanString(await sim.getSimOperatorNumeric(id));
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
          if (!(await radio.isRadioOn(id))) {
            return 0;
          }
        } catch (_error) {
          // Ignore when ohos.permission.GET_NETWORK_INFO is not declared.
        }
        try {
          const tech = await radio.getRadioTech(id);
          const psGen = mapRadioTechnology(tech.psRadioTech);
          if (psGen > 0) {
            return psGen;
          }
          const csGen = mapRadioTechnology(tech.csRadioTech);
          if (csGen > 0) {
            return csGen;
          }
        } catch (_error) {
          // Fall back to zero-permission getSignalInformation below.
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
          const code = cleanString(await sim.getISOCountryCodeForSim(id));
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
          const opName = cleanString(await sim.getOpName(id));
          if (opName.length > 0) {
            return opName;
          }
        } catch (_error) {
          // Try SPN fallback below.
        }
        try {
          const spn = cleanString(await sim.getSimSpn(id));
          if (spn.length > 0) {
            return spn;
          }
        } catch (_error) {
          // Try radio operator name fallback below.
        }
        try {
          const radioName = cleanString(await radio.getOperatorName(id));
          return radioName.length > 0 ? radioName : null;
        } catch (_error) {
          return null;
        }
      });
      AsyncFunction('getMobileCountryCodeAsync', async (): Promise<string | null> => {
        const numeric = await readOperatorNumeric();
        return isValidPlmnNumeric(numeric) ? numeric.slice(0, 3) : null;
      });
      AsyncFunction('getMobileNetworkCodeAsync', async (): Promise<string | null> => {
        const numeric = await readOperatorNumeric();
        return isValidPlmnNumeric(numeric) ? numeric.slice(3) : null;
      });
      AsyncFunction('getPermissionsAsync', async (): Promise<ExpoPermission> => new ExpoPermission(true, true));
      AsyncFunction('requestPermissionsAsync', async (): Promise<ExpoPermission> => new ExpoPermission(true, true));
    });
  }
}
