import { i18n, intl } from '@kit.LocalizationKit';
import {
  Events,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
} from '@expo-rnoh/expo-modules-core';

class DeviceLocale {
  public languageTag: string;
  public languageCode: string;
  public languageScriptCode: string | null;
  public regionCode: string;
  public languageRegionCode: string;
  public textDirection: string;
  public currencyCode: string | null = null;
  public currencySymbol: string | null = null;
  public languageCurrencyCode: string | null = null;
  public languageCurrencySymbol: string | null = null;
  public decimalSeparator: string | null = null;
  public digitGroupingSeparator: string | null = null;
  public measurementSystem: string | null = null;
  public temperatureUnit: string | null = null;

  constructor(tag: string) {
    const locale = new intl.Locale(tag);
    this.languageTag = tag;
    this.languageCode = locale.language;
    this.languageScriptCode = locale.script || null;
    this.regionCode = i18n.System.getSystemRegion();
    this.languageRegionCode = locale.region || this.regionCode;
    this.textDirection = i18n.isRTL(tag) ? 'rtl' : 'ltr';
  }
}

class DeviceCalendar {
  public calendar: string | null;
  public timeZone: string;
  public firstWeekday: number;
  public uses24hourClock: boolean;

  constructor() {
    const locale = i18n.System.getSystemLocale();
    const calendar = i18n.getCalendar(locale);
    this.calendar = new intl.Locale(locale).calendar || null;
    this.timeZone = calendar.getTimeZone();
    this.firstWeekday = calendar.getFirstDayOfWeek();
    this.uses24hourClock = i18n.System.is24HourClock();
  }
}

function locales(): DeviceLocale[] {
  const tags = i18n.System.getPreferredLanguageList();
  if (tags.length === 0) {
    tags.push(i18n.System.getSystemLocale());
  }
  return tags.map((tag: string) => new DeviceLocale(tag));
}

export class LocalizationModule extends Module {
  private observers: Map<string, string> = new Map();
  private timer: number = -1;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoLocalization');
      Events('onLocaleSettingsChanged', 'onCalendarSettingsChanged');
      Function('getLocales', () => locales());
      Function('getCalendars', () => [new DeviceCalendar()]);
      OnStartObserving((event: string) => {
        this.observers.set(event, this.snapshot(event));
        if (this.timer === -1) {
          this.timer = setInterval(() => {
            this.observers.forEach((previous: string, key: string) => {
              const current = this.snapshot(key);
              if (previous !== current) {
                this.observers.set(key, current);
                this.sendEvent(key, true);
              }
            });
          }, 3000);
        }
      });
      OnStopObserving((event: string) => {
        this.observers.delete(event);
        if (this.observers.size === 0) {
          this.unsubscribe();
        }
      });
      OnDestroy(() => {
        this.unsubscribe();
      });
    });
  }

  private snapshot(event: string): string {
    if (event === 'onCalendarSettingsChanged') {
      return JSON.stringify(new DeviceCalendar());
    }
    return JSON.stringify(locales());
  }

  private unsubscribe(): void {
    clearInterval(this.timer);
    this.timer = -1;
    this.observers.clear();
  }
}
