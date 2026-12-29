import { bundleManager } from '@kit.AbilityKit';
import { BusinessError, commonEventManager, systemDateTime } from '@kit.BasicServicesKit';
import { i18n, intl } from '@kit.LocalizationKit';
import {
  Events,
  ExpoModuleContext,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnAppEntersBackground,
  OnAppEntersForeground,
  OnCreate,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
} from '@expo-rnoh/expo-modules-core';

const LOCALE_SETTINGS_CHANGED: string = 'onLocaleSettingsChanged';
const CALENDAR_SETTINGS_CHANGED: string = 'onCalendarSettingsChanged';
const FALLBACK_POLL_INTERVAL_MS: number = 3000;
const SUPPORTS_RTL_META_KEY: string = 'ExpoLocalization_supportsRTL';
const FORCES_RTL_META_KEY: string = 'ExpoLocalization_forcesRTL';

function readAbilityMetadata(context: ExpoModuleContext, key: string): string | null {
  try {
    const entries: bundleManager.Metadata[] = context.ability.abilityInfo.metadata;
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (entry.name === key && entry.value.length > 0) {
        return entry.value;
      }
    }
  } catch {
    // Ignore metadata access errors when unavailable.
  }
  return null;
}

const USES_IMPERIAL: string[] = ['US', 'LR', 'MM'];
const USES_FAHRENHEIT: string[] = [
  'AG', 'BZ', 'VG', 'FM', 'MH', 'MS', 'KN', 'BS', 'CY', 'TC', 'US', 'LR', 'PW', 'KY',
];

const REGION_CURRENCY_ENTRIES: string[] = [
  'AD:EUR', 'AE:AED', 'AF:AFN', 'AG:XCD', 'AI:XCD', 'AL:ALL', 'AM:AMD', 'AO:AOA', 'AR:ARS', 'AS:USD',
  'AT:EUR', 'AU:AUD', 'AW:AWG', 'AX:EUR', 'AZ:AZN', 'BA:BAM', 'BB:BBD', 'BD:BDT', 'BE:EUR', 'BF:XOF',
  'BG:BGN', 'BH:BHD', 'BI:BIF', 'BJ:XOF', 'BL:EUR', 'BM:BMD', 'BN:BND', 'BO:BOB', 'BQ:USD', 'BR:BRL',
  'BS:BSD', 'BT:BTN', 'BV:NOK', 'BW:BWP', 'BY:BYN', 'BZ:BZD', 'CA:CAD', 'CC:AUD', 'CD:CDF', 'CF:XAF',
  'CG:XAF', 'CH:CHF', 'CI:XOF', 'CK:NZD', 'CL:CLP', 'CM:XAF', 'CN:CNY', 'CO:COP', 'CR:CRC', 'CU:CUP',
  'CV:CVE', 'CW:ANG', 'CX:AUD', 'CY:EUR', 'CZ:CZK', 'DE:EUR', 'DJ:DJF', 'DK:DKK', 'DM:XCD', 'DO:DOP',
  'DZ:DZD', 'EC:USD', 'EE:EUR', 'EG:EGP', 'EH:MAD', 'ER:ERN', 'ES:EUR', 'ET:ETB', 'FI:EUR', 'FJ:FJD',
  'FK:FKP', 'FM:USD', 'FO:DKK', 'FR:EUR', 'GA:XAF', 'GB:GBP', 'GD:XCD', 'GE:GEL', 'GF:EUR', 'GG:GBP',
  'GH:GHS', 'GI:GIP', 'GL:DKK', 'GM:GMD', 'GN:GNF', 'GP:EUR', 'GQ:XAF', 'GR:EUR', 'GS:GBP', 'GT:GTQ',
  'GU:USD', 'GW:XOF', 'GY:GYD', 'HK:HKD', 'HM:AUD', 'HN:HNL', 'HR:EUR', 'HT:HTG', 'HU:HUF', 'ID:IDR',
  'IE:EUR', 'IL:ILS', 'IM:GBP', 'IN:INR', 'IO:USD', 'IQ:IQD', 'IR:IRR', 'IS:ISK', 'IT:EUR', 'JE:GBP',
  'JM:JMD', 'JO:JOD', 'JP:JPY', 'KE:KES', 'KG:KGS', 'KH:KHR', 'KI:AUD', 'KM:KMF', 'KN:XCD', 'KP:KPW',
  'KR:KRW', 'KW:KWD', 'KY:KYD', 'KZ:KZT', 'LA:LAK', 'LB:LBP', 'LC:XCD', 'LI:CHF', 'LK:LKR', 'LR:LRD',
  'LS:LSL', 'LT:EUR', 'LU:EUR', 'LV:EUR', 'LY:LYD', 'MA:MAD', 'MC:EUR', 'MD:MDL', 'ME:EUR', 'MF:EUR',
  'MG:MGA', 'MH:USD', 'MK:MKD', 'ML:XOF', 'MM:MMK', 'MN:MNT', 'MO:MOP', 'MP:USD', 'MQ:EUR', 'MR:MRU',
  'MS:XCD', 'MT:EUR', 'MU:MUR', 'MV:MVR', 'MW:MWK', 'MX:MXN', 'MY:MYR', 'MZ:MZN', 'NA:NAD', 'NC:XPF',
  'NE:XOF', 'NF:AUD', 'NG:NGN', 'NI:NIO', 'NL:EUR', 'NO:NOK', 'NP:NPR', 'NR:AUD', 'NU:NZD', 'NZ:NZD',
  'OM:OMR', 'PA:PAB', 'PE:PEN', 'PF:XPF', 'PG:PGK', 'PH:PHP', 'PK:PKR', 'PL:PLN', 'PM:EUR', 'PN:NZD',
  'PR:USD', 'PS:ILS', 'PT:EUR', 'PW:USD', 'PY:PYG', 'QA:QAR', 'RE:EUR', 'RO:RON', 'RS:RSD', 'RU:RUB',
  'RW:RWF', 'SA:SAR', 'SB:SBD', 'SC:SCR', 'SD:SDG', 'SE:SEK', 'SG:SGD', 'SH:SHP', 'SI:EUR', 'SJ:NOK',
  'SK:EUR', 'SL:SLL', 'SM:EUR', 'SN:XOF', 'SO:SOS', 'SR:SRD', 'SS:SSP', 'ST:STN', 'SV:USD', 'SX:ANG',
  'SY:SYP', 'SZ:SZL', 'TC:USD', 'TD:XAF', 'TF:EUR', 'TG:XOF', 'TH:THB', 'TJ:TJS', 'TK:NZD', 'TL:USD',
  'TM:TMT', 'TN:TND', 'TO:TOP', 'TR:TRY', 'TT:TTD', 'TV:AUD', 'TW:TWD', 'TZ:TZS', 'UA:UAH', 'UG:UGX',
  'UM:USD', 'US:USD', 'UY:UYU', 'UZ:UZS', 'VA:EUR', 'VC:XCD', 'VE:VES', 'VG:USD', 'VI:USD', 'VN:VND',
  'VU:VUV', 'WF:XPF', 'WS:WST', 'YE:YER', 'YT:EUR', 'ZA:ZAR', 'ZM:ZMW', 'ZW:ZWL',
];

function buildRegionCurrencyMap(): Map<string, string> {
  const map: Map<string, string> = new Map<string, string>();
  for (let i = 0; i < REGION_CURRENCY_ENTRIES.length; i++) {
    const entry = REGION_CURRENCY_ENTRIES[i];
    const sep = entry.indexOf(':');
    if (sep > 0) {
      map.set(entry.substring(0, sep), entry.substring(sep + 1));
    }
  }
  return map;
}

const REGION_CURRENCY_MAP: Map<string, string> = buildRegionCurrencyMap();

class EmptyPayload {}

class ParsedLocaleParts {
  public language: string | null = null;
  public script: string | null = null;
  public region: string | null = null;
}

class NumberSeparators {
  public decimal: string | null = null;
  public group: string | null = null;
}

function cleanNonEmpty(value: string | undefined | null): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function safeGetSystemRegion(): string | null {
  try {
    const region = cleanNonEmpty(i18n.System.getSystemRegion());
    return region === null ? null : region.toUpperCase();
  } catch {
    return null;
  }
}

function safeGetSystemLocaleTag(): string {
  try {
    const instanceTag = cleanNonEmpty(i18n.System.getSystemLocaleInstance().toString());
    if (instanceTag !== null) {
      return instanceTag;
    }
  } catch {
    // Fall back to legacy getSystemLocale below.
  }
  try {
    const legacyTag = cleanNonEmpty(i18n.System.getSystemLocale());
    if (legacyTag !== null) {
      return legacyTag;
    }
  } catch {
    // Fall back to default tag below.
  }
  return 'en-US';
}

function safeIs24HourClock(): boolean {
  try {
    return i18n.System.is24HourClock();
  } catch {
    return false;
  }
}

function parseLocaleTag(tag: string): ParsedLocaleParts {
  const result = new ParsedLocaleParts();
  try {
    const parsed = new Intl.Locale(tag);
    result.language = cleanNonEmpty(parsed.language);
    result.script = cleanNonEmpty(parsed.script);
    const region = cleanNonEmpty(parsed.region);
    result.region = region === null ? null : region.toUpperCase();
    return result;
  } catch {
    // Fall back to @kit.LocalizationKit intl.Locale.
  }
  try {
    const parsed = new intl.Locale(tag);
    result.language = cleanNonEmpty(parsed.language);
    result.script = cleanNonEmpty(parsed.script);
    const region = cleanNonEmpty(parsed.region);
    result.region = region === null ? null : region.toUpperCase();
    return result;
  } catch {
    // Fall back to manual subtag split.
  }
  const baseTag = tag.split('-u-')[0].split('-x-')[0];
  const segments = baseTag.replace(new RegExp('_', 'g'), '-').split('-');
  if (segments.length > 0) {
    result.language = cleanNonEmpty(segments[0]);
  }
  for (let i = 1; i < segments.length; i++) {
    const part = segments[i];
    if (result.script === null && new RegExp('^[A-Za-z]{4}$').test(part)) {
      result.script = part.charAt(0).toUpperCase() + part.substring(1).toLowerCase();
    } else if (result.region === null && new RegExp('^([A-Za-z]{2}|[0-9]{3})$').test(part)) {
      result.region = part.toUpperCase();
    }
  }
  return result;
}

function normalizeLanguageTag(
  tag: string,
  parsedRegion: string | null,
  fallbackRegion: string | null
): string {
  if (parsedRegion !== null || fallbackRegion === null) {
    return tag;
  }
  try {
    const opts: Intl.LocaleOptions = { region: fallbackRegion };
    return new Intl.Locale(tag, opts).toString();
  } catch {
    return tag + '-' + fallbackRegion;
  }
}

function getMeasurementSystem(region: string | null): string | null {
  if (region === null) {
    return null;
  }
  if (region === 'GB') {
    return 'uk';
  }
  if (USES_IMPERIAL.includes(region)) {
    return 'us';
  }
  return 'metric';
}

function getTemperatureUnit(region: string | null): string | null {
  try {
    const unitType: i18n.TemperatureType = i18n.System.getTemperatureType();
    if (unitType === i18n.TemperatureType.CELSIUS) {
      return 'celsius';
    }
    if (unitType === i18n.TemperatureType.FAHRENHEIT) {
      return 'fahrenheit';
    }
  } catch {
    // Fall back to region table below.
  }
  if (region === null) {
    return null;
  }
  return USES_FAHRENHEIT.includes(region) ? 'fahrenheit' : 'celsius';
}

function getCurrencyCodeForRegion(region: string | null): string | null {
  if (region === null) {
    return null;
  }
  const code = REGION_CURRENCY_MAP.get(region.toUpperCase());
  return code !== undefined ? code : null;
}

function getCurrencySymbol(localeTag: string, currencyCode: string | null): string | null {
  if (currencyCode === null) {
    return null;
  }
  try {
    const opts: Intl.NumberFormatOptions = {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay: 'symbol',
    };
    const parts: Intl.NumberFormatPart[] = new Intl.NumberFormat(localeTag, opts).formatToParts(0);
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].type === 'currency') {
        const value = cleanNonEmpty(parts[i].value);
        if (value !== null) {
          return value;
        }
      }
    }
  } catch {
    // Fall back to @kit.LocalizationKit intl.NumberFormat.
  }
  try {
    const intlOpts: intl.NumberOptions = {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay: 'symbol',
    };
    const formatted: string = new intl.NumberFormat(localeTag, intlOpts).format(0);
    const stripped = formatted.replace(new RegExp('[0-9.,\\s\\u00A0\\u202F+-]+', 'g'), '');
    const value = cleanNonEmpty(stripped);
    if (value !== null) {
      return value;
    }
  } catch {
    // Fall back to currency code.
  }
  return currencyCode;
}

function getNumberSeparators(localeTag: string): NumberSeparators {
  const result = new NumberSeparators();
  try {
    const parts: Intl.NumberFormatPart[] = new Intl.NumberFormat(localeTag).formatToParts(100000.1);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.type === 'decimal' && result.decimal === null && part.value.length > 0) {
        result.decimal = part.value;
      } else if (part.type === 'group' && result.group === null && part.value.length > 0) {
        result.group = part.value;
      }
    }
  } catch {
    // Fall back to @kit.LocalizationKit intl.NumberFormat below.
  }
  if (result.decimal === null) {
    try {
      const sample: string = new intl.NumberFormat(localeTag).format(1.1);
      const match = sample.match(new RegExp('[0-9]([^0-9]+)[0-9]'));
      if (match !== null && match.length > 1 && match[1].length > 0) {
        result.decimal = match[1];
      }
    } catch {
      // Leave null when formatting fails.
    }
  }
  if (result.group === null) {
    try {
      const sample: string = new intl.NumberFormat(localeTag).format(100000);
      const match = sample.match(new RegExp('[^0-9]+'));
      if (match !== null && match.length > 0 && match[0].length > 0) {
        result.group = match[0];
      }
    } catch {
      // Leave null when formatting fails.
    }
  }
  return result;
}

function normalizeCalendarId(raw: string | undefined | null): string | null {
  const cleaned = cleanNonEmpty(raw);
  if (cleaned === null) {
    return null;
  }
  const normalized = cleaned.toLowerCase();
  if (normalized === 'gregorian') {
    return 'gregory';
  }
  if (normalized === 'islamicc') {
    return 'islamic-civil';
  }
  return normalized;
}

function resolveCalendarIdentifier(localeTag: string): string {
  try {
    const sysCal = normalizeCalendarId(i18n.System.getSystemLocaleInstance().calendar);
    if (sysCal !== null) {
      return sysCal;
    }
  } catch {
    // Continue to next source.
  }
  try {
    const localeCal = normalizeCalendarId(new Intl.Locale(localeTag).calendar);
    if (localeCal !== null) {
      return localeCal;
    }
  } catch {
    // Continue to next source.
  }
  try {
    const dtfCal = normalizeCalendarId(new Intl.DateTimeFormat(localeTag).resolvedOptions().calendar);
    if (dtfCal !== null) {
      return dtfCal;
    }
  } catch {
    // Fall back to gregory.
  }
  return 'gregory';
}

function resolveTimeZone(calendar: i18n.Calendar): string | null {
  try {
    const sysTz = cleanNonEmpty(systemDateTime.getTimezoneSync());
    if (sysTz !== null) {
      return sysTz;
    }
  } catch {
    // Continue to next source.
  }
  try {
    const i18nTz = cleanNonEmpty(i18n.getTimeZone().getID());
    if (i18nTz !== null) {
      return i18nTz;
    }
  } catch {
    // Continue to next source.
  }
  try {
    const dtfTz = cleanNonEmpty(new Intl.DateTimeFormat().resolvedOptions().timeZone);
    if (dtfTz !== null) {
      return dtfTz;
    }
  } catch {
    // Continue to next source.
  }
  try {
    const calTz = cleanNonEmpty(calendar.getTimeZone());
    if (calTz !== null) {
      return calTz;
    }
  } catch {
    // Return null below.
  }
  return null;
}

function resolveFirstWeekday(calendar: i18n.Calendar): number {
  try {
    const day: i18n.WeekDay = i18n.System.getFirstDayOfWeek();
    switch (day) {
      case i18n.WeekDay.SUN:
        return 1;
      case i18n.WeekDay.MON:
        return 2;
      case i18n.WeekDay.TUE:
        return 3;
      case i18n.WeekDay.WED:
        return 4;
      case i18n.WeekDay.THU:
        return 5;
      case i18n.WeekDay.FRI:
        return 6;
      case i18n.WeekDay.SAT:
        return 7;
      default:
        break;
    }
  } catch {
    // Fall back to calendar firstDayOfWeek below.
  }
  try {
    const calDay: number = calendar.getFirstDayOfWeek();
    if (calDay >= 1 && calDay <= 7) {
      return calDay;
    }
  } catch {
    // Fall back to Sunday (1).
  }
  return 1;
}

class DeviceLocale {
  public languageTag: string;
  public languageCode: string | null;
  public languageScriptCode: string | null;
  public regionCode: string | null;
  public languageRegionCode: string | null;
  public textDirection: string;
  public currencyCode: string | null;
  public currencySymbol: string | null;
  public languageCurrencyCode: string | null;
  public languageCurrencySymbol: string | null;
  public decimalSeparator: string | null;
  public digitGroupingSeparator: string | null;
  public measurementSystem: string | null;
  public temperatureUnit: string | null;

  constructor(tag: string) {
    const parsed = parseLocaleTag(tag);
    const systemRegion = safeGetSystemRegion();
    const systemLocaleTag = safeGetSystemLocaleTag();

    this.regionCode = systemRegion !== null ? systemRegion : parsed.region;
    this.languageRegionCode = parsed.region !== null ? parsed.region : this.regionCode;
    this.languageTag = normalizeLanguageTag(tag, parsed.region, this.regionCode);
    this.languageCode = parsed.language;
    this.languageScriptCode = parsed.script;
    try {
      this.textDirection = i18n.isRTL(this.languageTag) ? 'rtl' : 'ltr';
    } catch {
      this.textDirection = 'ltr';
    }

    this.currencyCode = getCurrencyCodeForRegion(this.regionCode);
    this.currencySymbol = getCurrencySymbol(systemLocaleTag, this.currencyCode);
    this.languageCurrencyCode = getCurrencyCodeForRegion(this.languageRegionCode);
    this.languageCurrencySymbol = getCurrencySymbol(this.languageTag, this.languageCurrencyCode);

    const seps = getNumberSeparators(this.languageTag);
    this.decimalSeparator = seps.decimal;
    this.digitGroupingSeparator = seps.group;

    const effectiveRegion = this.regionCode !== null ? this.regionCode : this.languageRegionCode;
    this.measurementSystem = getMeasurementSystem(effectiveRegion);
    this.temperatureUnit = getTemperatureUnit(effectiveRegion);
  }
}

class DeviceCalendar {
  public calendar: string;
  public timeZone: string | null;
  public firstWeekday: number;
  public uses24hourClock: boolean;

  constructor() {
    const localeTag = safeGetSystemLocaleTag();
    const calendar = i18n.getCalendar(localeTag);
    this.calendar = resolveCalendarIdentifier(localeTag);
    this.timeZone = resolveTimeZone(calendar);
    this.firstWeekday = resolveFirstWeekday(calendar);
    this.uses24hourClock = safeIs24HourClock();
  }
}

function getLocalesList(): DeviceLocale[] {
  let tags: string[] = [];
  try {
    tags = i18n.System.getPreferredLanguageList();
  } catch {
    tags = [];
  }
  if (tags.length === 0) {
    tags = [safeGetSystemLocaleTag()];
  }
  return tags.map((tag: string) => new DeviceLocale(tag));
}

export class LocalizationModule extends Module {
  private observers: Map<string, string> = new Map<string, string>();
  private fallbackTimer: number = -1;
  private subscriber: commonEventManager.CommonEventSubscriber | null = null;
  private isSubscribing: boolean = false;
  private pendingUnsubscribe: boolean = false;
  private isBackground: boolean = false;
  private destroyed: boolean = false;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoLocalization');
      Events(LOCALE_SETTINGS_CHANGED, CALENDAR_SETTINGS_CHANGED);
      Function('getLocales', (): DeviceLocale[] => getLocalesList());
      Function('getCalendars', (): DeviceCalendar[] => [new DeviceCalendar()]);
      OnCreate((): void => {
        this.applyRTLPreferences();
      });
      OnStartObserving((event: string): void => {
        if (this.destroyed) {
          return;
        }
        this.observers.set(event, this.snapshot(event));
        this.pendingUnsubscribe = false;
        this.startCommonEventSubscriber();
      });
      OnStopObserving((event: string): void => {
        this.observers.delete(event);
        if (this.observers.size === 0) {
          this.stopFallbackTimer();
          this.stopCommonEventSubscriber();
        }
      });
      OnAppEntersBackground((): void => {
        this.isBackground = true;
        this.stopFallbackTimer();
      });
      OnAppEntersForeground((): void => {
        this.isBackground = false;
        if (!this.destroyed && this.observers.size > 0) {
          this.checkForChanges();
          if (this.subscriber === null && !this.isSubscribing) {
            this.startCommonEventSubscriber();
          }
        }
      });
      OnDestroy((): void => {
        this.destroyed = true;
        this.observers.clear();
        this.stopFallbackTimer();
        this.stopCommonEventSubscriber();
      });
    });
  }

  private applyRTLPreferences(): void {
    const supportsRTL = readAbilityMetadata(this.appContext, SUPPORTS_RTL_META_KEY);
    const forcesRTL = readAbilityMetadata(this.appContext, FORCES_RTL_META_KEY);
    if (forcesRTL === 'true') {
      this.appContext.allowRTL(true);
      this.appContext.forceRTL(true);
    } else if (supportsRTL === 'true' || supportsRTL === 'false') {
      const allowed = supportsRTL === 'true';
      this.appContext.allowRTL(allowed);
      if (forcesRTL === 'false') {
        this.appContext.forceRTL(false);
      }
    }
  }

  private snapshot(event: string): string {
    if (event === CALENDAR_SETTINGS_CHANGED) {
      return JSON.stringify(new DeviceCalendar());
    }
    return JSON.stringify(getLocalesList());
  }

  private checkForChanges(): void {
    this.observers.forEach((previous: string, key: string) => {
      const current = this.snapshot(key);
      if (previous !== current) {
        this.observers.set(key, current);
        this.sendEvent(key, new EmptyPayload());
      }
    });
  }

  private startFallbackTimer(): void {
    if (
      this.fallbackTimer !== -1 ||
      this.destroyed ||
      this.isBackground ||
      this.observers.size === 0
    ) {
      return;
    }
    this.fallbackTimer = setInterval((): void => {
      this.checkForChanges();
    }, FALLBACK_POLL_INTERVAL_MS);
  }

  private stopFallbackTimer(): void {
    if (this.fallbackTimer !== -1) {
      clearInterval(this.fallbackTimer);
      this.fallbackTimer = -1;
    }
  }

  private startCommonEventSubscriber(): void {
    if (this.subscriber !== null) {
      this.pendingUnsubscribe = false;
      return;
    }
    const subscribeInfo: commonEventManager.CommonEventSubscribeInfo = {
      events: [
        commonEventManager.Support.COMMON_EVENT_LOCALE_CHANGED,
        commonEventManager.Support.COMMON_EVENT_TIME_CHANGED,
        commonEventManager.Support.COMMON_EVENT_TIMEZONE_CHANGED,
      ],
    };
    try {
      const sub = commonEventManager.createSubscriberSync(subscribeInfo);
      this.subscriber = sub;
      this.isSubscribing = true;
      this.pendingUnsubscribe = false;
      commonEventManager.subscribeToEvent(sub, (_data: commonEventManager.CommonEventData): void => {
        if (this.destroyed || this.subscriber !== sub || this.observers.size === 0) {
          return;
        }
        this.checkForChanges();
      }).then((): void => {
        if (this.subscriber !== sub) {
          this.unsubscribeHandle(sub);
          return;
        }
        this.isSubscribing = false;
        if (this.destroyed || this.pendingUnsubscribe || this.observers.size === 0) {
          this.pendingUnsubscribe = false;
          this.subscriber = null;
          this.unsubscribeHandle(sub);
          return;
        }
        this.stopFallbackTimer();
        this.checkForChanges();
      }).catch((_error: BusinessError): void => {
        if (this.subscriber === sub) {
          this.subscriber = null;
          this.isSubscribing = false;
          this.pendingUnsubscribe = false;
        }
        if (!this.destroyed && this.observers.size > 0 && !this.isBackground) {
          this.startFallbackTimer();
        }
      });
    } catch {
      this.subscriber = null;
      this.isSubscribing = false;
      this.pendingUnsubscribe = false;
      if (!this.destroyed && this.observers.size > 0 && !this.isBackground) {
        this.startFallbackTimer();
      }
    }
  }

  private unsubscribeHandle(sub: commonEventManager.CommonEventSubscriber): void {
    try {
      commonEventManager.unsubscribe(sub);
    } catch {
      // Ignore unsubscribe failures during teardown.
    }
  }

  private stopCommonEventSubscriber(): void {
    if (this.subscriber === null) {
      this.pendingUnsubscribe = false;
      return;
    }
    if (this.isSubscribing) {
      this.pendingUnsubscribe = true;
      return;
    }
    const sub = this.subscriber;
    this.subscriber = null;
    this.pendingUnsubscribe = false;
    this.unsubscribeHandle(sub);
  }
}
