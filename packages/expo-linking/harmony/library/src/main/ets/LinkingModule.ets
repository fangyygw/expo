import { bundleManager, Want } from '@kit.AbilityKit';
import { uri } from '@kit.ArkTS';
import {
  Events,
  ExpoModuleContext,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
  OnURL,
  OnWant,
} from '@expo-rnoh/expo-modules-core';

class URLChange {
  public url: string;

  constructor(url: string) {
    this.url = url;
  }
}

export class LinkingModule extends Module {
  private initial: string | null = null;
  private subscribed: boolean = false;
  private awaitingFirstObserver: boolean = true;
  private pending: boolean = false;
  private ownSkillUris: bundleManager.SkillUrl[] | null = null;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.initial = context.launchUri || null;
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoLinking');
      Events('onURLReceived');
      Function('getLinkingURL', () => {
        this.pending = false;
        return this.initial;
      });
      Function('clearInitialURL', () => {
        this.pending = false;
        this.initial = null;
        return null;
      });
      Function('canOpenOwnURL', (args: Object[]) => {
        if (args.length === 0 || typeof args[0] !== 'string') {
          return false;
        }
        return this.canOpenOwnURL(args[0] as string);
      });
      OnWant((want: Want) => {
        // A Want can arrive before the registry exists. Core replays it when the
        // module is installed. Only onURL emits a live event for an existing host.
        if (want.uri) {
          this.initial = want.uri;
        }
      });
      OnURL((url: string) => {
        if (!url) {
          return;
        }
        this.initial = url;
        if (this.subscribed) {
          this.sendEvent('onURLReceived', new URLChange(url));
        } else if (this.awaitingFirstObserver) {
          // Preserve the last delivery between Router's initial read and subscribe.
          this.pending = true;
        }
      });
      OnStartObserving('onURLReceived', () => {
        this.subscribed = true;
        this.awaitingFirstObserver = false;
        const url = this.initial;
        if (url && this.pending) {
          this.pending = false;
          this.sendEvent('onURLReceived', new URLChange(url));
        }
      });
      OnStopObserving('onURLReceived', () => {
        this.subscribed = false;
      });
      OnDestroy(() => {
        this.subscribed = false;
        this.pending = false;
        this.ownSkillUris = null;
      });
    });
  }

  private getOwnSkillUris(): bundleManager.SkillUrl[] {
    if (this.ownSkillUris !== null) {
      return this.ownSkillUris;
    }
    const collected: bundleManager.SkillUrl[] = [];
    try {
      const flags = bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_HAP_MODULE
        | bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_ABILITY
        | bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_SKILL;
      const info = bundleManager.getBundleInfoForSelfSync(flags);
      const modules = info.hapModulesInfo;
      if (modules) {
        for (let i = 0; i < modules.length; i++) {
          const abilities = modules[i].abilitiesInfo;
          if (!abilities) {
            continue;
          }
          for (let j = 0; j < abilities.length; j++) {
            const ability = abilities[j];
            if (!ability.enabled || !ability.skills) {
              continue;
            }
            const skills = ability.skills;
            for (let k = 0; k < skills.length; k++) {
              const uris = skills[k].uris;
              if (!uris) {
                continue;
              }
              for (let m = 0; m < uris.length; m++) {
                if (uris[m].scheme) {
                  collected.push(uris[m]);
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.warn('ExpoLinking: failed to read self skills: ' + (error as Error).message);
    }
    this.ownSkillUris = collected;
    return collected;
  }

  private parseURI(raw: string): uri.URI | null {
    try {
      return new uri.URI(raw);
    } catch (error) {
      try {
        return new uri.URI(encodeURI(raw));
      } catch (encodeError) {
        return null;
      }
    }
  }

  private matchesSkillUri(parsed: uri.URI, skillUri: bundleManager.SkillUrl): boolean {
    const parsedScheme = parsed.scheme ? parsed.scheme : '';
    if (!parsedScheme || !skillUri.scheme) {
      return false;
    }
    if (parsedScheme.toLowerCase() !== skillUri.scheme.toLowerCase()) {
      return false;
    }
    if (skillUri.host) {
      const parsedHost = parsed.host ? parsed.host : '';
      if (parsedHost.toLowerCase() !== skillUri.host.toLowerCase()) {
        return false;
      }
      if (skillUri.port > 0 && parsed.port !== String(skillUri.port)) {
        return false;
      }
      const parsedPath = parsed.path ? parsed.path : '';
      if (skillUri.path && parsedPath !== skillUri.path) {
        return false;
      }
      if (skillUri.pathStartWith && !parsedPath.startsWith(skillUri.pathStartWith)) {
        return false;
      }
      if (skillUri.pathRegex) {
        try {
          const pattern = new RegExp(skillUri.pathRegex);
          if (!pattern.test(parsedPath)) {
            return false;
          }
        } catch (error) {
          return false;
        }
      }
    }
    return true;
  }

  private canOpenOwnURL(rawUrl: string): boolean {
    if (!rawUrl) {
      return false;
    }
    const parsed = this.parseURI(rawUrl);
    if (parsed === null) {
      return false;
    }
    const skillUris = this.getOwnSkillUris();
    for (let i = 0; i < skillUris.length; i++) {
      if (this.matchesSkillUri(parsed, skillUris[i])) {
        return true;
      }
    }
    return false;
  }
}
