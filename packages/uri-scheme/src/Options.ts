export type Options = {
  uri: string;
  projectRoot: string;
  ios?: boolean;
  android?: boolean;
  harmony?: boolean;
  /** Override the path to HarmonyOS module.json5. */
  modulePath?: string;
  /** Ability name. Defaults to module.mainElement. */
  ability?: string;
  /** Bundle name for an explicit device launch. */
  bundleName?: string;
  /** hdc target from hdc list targets. */
  device?: string;
  dryRun?: boolean;
  name?: string;
  role?: string;
  /**
   * Custom path to an AndroidManifest.xml
   */
  manifestPath?: string;
  /**
   * Custom path to an Info.plist
   */
  infoPath?: string;
};

export class CommandError extends Error {
  origin = 'uri-scheme';

  constructor(
    message: string,
    public command?: string
  ) {
    super(message);
  }
}
