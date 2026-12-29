const fs = require('node:fs');
const path = require('node:path');

function resolveLogBoxBundleDir({ packages, logBoxSource, app }) {
  const candidates = [path.join(packages.get('@expo/log-box'), 'dist/ExpoLogBox.bundle')];
  if (logBoxSource) {
    candidates.push(path.join(logBoxSource, 'dist/ExpoLogBox.bundle'));
  }
  try {
    const upstreamPkg = require.resolve('@expo/log-box/package.json', { paths: [app] });
    candidates.push(path.join(path.dirname(upstreamPkg), 'dist/ExpoLogBox.bundle'));
  } catch {}
  return candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) ?? null;
}

function configureHost({
  packages,
  nativeName,
  dev,
  buildMode = 'debug',
  logBoxSource,
  metroPort,
  ets,
  manifest,
  exp,
  app,
  raw,
  updates,
}) {
  const page = path.join(ets, 'pages/Index.ets');
  const imports = [];
  let fields = '';
  let body = fs.readFileSync(page, 'utf8');
  const updateLoader = packages.has('expo-updates') && !dev && !metroPort;
  const metroOrigin = metroPort ? 'http://127.0.0.1:' + metroPort : '';
  const metroUrl =
    metroOrigin +
    '/.expo/.virtual-metro-entry.bundle?platform=harmony&dev=true&minify=false&hot=true&transform.engine=hermes';
  const expoErrorsDest = path.join(ets, 'ExpoErrors.ets');
  const logBoxBundleDest = path.join(raw, 'ExpoLogBox.bundle');
  const useLogBox = packages.has('@expo/log-box') && buildMode !== 'release';
  const expoErrorsSrc = useLogBox
    ? path.join(packages.get('@expo/log-box'), 'harmony/entry/ExpoErrors.ets')
    : '';
  const mountLogBox = useLogBox && fs.existsSync(expoErrorsSrc);
  if (dev || metroPort) {
    const permissions = (manifest.module.requestPermissions ??= []);
    if (!permissions.some((permission) => permission.name === 'ohos.permission.INTERNET')) {
      permissions.push({ name: 'ohos.permission.INTERNET' });
    }
    body = body.replace(
      '    const context = AppStorage',
      "    if (AppStorage.get<boolean>('ExpoDevMenuOpen') === true) {\n      AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', false);\n      return true;\n    }\n    const context = AppStorage"
    );
  }
  if (metroPort && !dev) {
    imports.push("import { MetroJSBundleProvider } from '@rnoh/react-native-openharmony';");
    fields += `\n  private metro = new MetroJSBundleProvider('${metroUrl}', ['main']);\n`;
    body = body.replace('ExpoRoot({', 'ExpoRoot({ bundle: this.metro, enableDebugger: true,');
    if (!body.includes('bundle: this.metro'))
      throw new Error('Missing ExpoRoot in the HarmonyOS host');
  }
  if (dev || updateLoader) imports.push("import { common } from '@kit.AbilityKit';");
  if (updateLoader) {
    imports.push(`import { selectUpdateBundle } from '${nativeName('expo-updates')}';`);
    body = body.replace('ExpoRoot({', 'ExpoRoot({ bundle: this.selectedBundle,');
    fields += `
  private selectedBundle = selectUpdateBundle(this.getUIContext().getHostContext()! as common.UIAbilityContext);
`;
    const pem = path.join(raw, 'expo-updates.pem');
    if (updates?.codeSigningCertificate) {
      const cert = fs.readFileSync(path.resolve(app, updates.codeSigningCertificate), 'utf8');
      if (
        !/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/.test(cert.trim()) ||
        cert.includes('PRIVATE KEY')
      )
        throw new Error('Expected a public X509 certificate');
      fs.writeFileSync(pem, cert.trim() + '\n');
    } else if (fs.existsSync(pem)) fs.unlinkSync(pem);
  }
  if (mountLogBox) {
    imports.push("import { ExpoErrors } from '../ExpoErrors';");
    fs.copyFileSync(expoErrorsSrc, expoErrorsDest);
    const bundleDir = resolveLogBoxBundleDir({ packages, logBoxSource, app });
    if (bundleDir) {
      fs.rmSync(logBoxBundleDest, { recursive: true, force: true });
      fs.cpSync(bundleDir, logBoxBundleDest, { recursive: true });
    } else if (fs.existsSync(logBoxBundleDest)) {
      fs.rmSync(logBoxBundleDest, { recursive: true, force: true });
    }
  } else {
    if (fs.existsSync(expoErrorsDest)) fs.rmSync(expoErrorsDest, { force: true });
    if (fs.existsSync(logBoxBundleDest)) {
      fs.rmSync(logBoxBundleDest, { recursive: true, force: true });
    }
  }
  if (dev) {
    for (const name of [
      'expo-dev-launcher',
      'expo-dev-menu-interface',
      'expo-dev-client',
      '@expo/log-box',
    ])
      if (!packages.has(name)) throw new Error('Development client requires ' + name);
    imports.push(
      "import { MetroJSBundleProvider, JSBundleProvider } from '@rnoh/react-native-openharmony';",
      `import { LauncherView } from '${nativeName('expo-dev-launcher')}';`,
      `import { Launcher, registerLauncher } from '${nativeName('expo-dev-menu-interface')}';`
    );
    fields += `
  @State private project: string = '';
  private provider: JSBundleProvider | undefined = undefined;
  private host(): common.UIAbilityContext {
    return this.getUIContext().getHostContext() as common.UIAbilityContext;
  }
  private logBoxDevServerOrigin(): string {
    const candidate = this.project;
    if (candidate.startsWith('http://') || candidate.startsWith('https://')) {
      const schemeEnd = candidate.indexOf('://') + 3;
      const pathStart = candidate.indexOf('/', schemeEnd);
      return pathStart === -1 ? candidate : candidate.slice(0, pathStart);
    }
    return '${metroOrigin}';
  }
  private open(url: string): void {
    this.provider = url === 'embedded' ? undefined : new MetroJSBundleProvider(url, ['main']);
    this.project = url;
  }
  aboutToAppear(): void {
    const launcher: Launcher = {
      load: (url: string): void => {
        this.project = '';
        setTimeout(() => this.open(url), 16);
      },
      current: (): string => this.project,
      home: (): void => { this.project = ''; }
    };
    registerLauncher(this.host(), launcher);${metroPort ? "\n    this.open('" + metroUrl + "');" : ''}
  }
  aboutToDisappear(): void {
    registerLauncher(this.host());
  }
`;
    body = body.replace(
      '    const context = AppStorage',
      "    if (this.project === '') return false;\n    const context = AppStorage"
    );
    const errorsNode = mountLogBox
      ? '\n      ExpoErrors({ devServerOrigin: this.logBoxDevServerOrigin() })'
      : '';
    body = body.replace(
      /      ExpoRoot\(\{([^\n]+)\}\)/,
      `      if (this.project === '') {
        LauncherView({ open: (url: string): void => this.open(url)${metroPort ? ", defaultUrl: '" + metroUrl + "'" : ''} })
      } else {
        ExpoRoot({ bundle: this.provider, enableDebugger: true, hostUrl: this.project, onGoHome: (): void => { this.project = ''; },$1})
      }${errorsNode}`
    );
  } else if (mountLogBox) {
    body = body.replace(
      /      ExpoRoot\(\{([^\n]+)\}\)/,
      `      ExpoRoot({$1})\n      ExpoErrors({ devServerOrigin: '${metroOrigin}' })`
    );
  }
  fs.writeFileSync(
    page,
    imports.join('\n') + '\n' + body.replace('struct Index {', 'struct Index {' + fields)
  );
  const module = manifest.module;
  if (exp.harmony?.pushKitEnabled) {
    if (!packages.has('expo-notifications'))
      throw new Error('pushKitEnabled requires expo-notifications');
    fs.writeFileSync(
      path.join(ets, 'EntryAbility.ets'),
      `import { AbilityConstant, Want } from '@kit.AbilityKit';
import { ExpoAbility } from '${nativeName('expo')}';
import { installExpoPush } from '${nativeName('expo-notifications')}';
export default class EntryAbility extends ExpoAbility {
  private releasePush?: () => void;
  public override onCreate(want: Want, launch: AbilityConstant.LaunchParam): void {
    super.onCreate(want, launch);
    this.releasePush = installExpoPush(this);
  }
  public override onDestroy(): void {
    this.releasePush?.();
    this.releasePush = undefined;
    super.onDestroy();
  }
}
`
    );
    const ability = module.abilities[0];
    const skills = Array.isArray(ability.skills) ? ability.skills : [];
    const hasPushListener = skills.some(
      (skill) => Array.isArray(skill.actions) && skill.actions.includes('action.ohos.push.listener')
    );
    if (!hasPushListener) {
      skills.push({ actions: ['action.ohos.push.listener'] });
    }
    ability.skills = skills;
  }
  const modes = [];
  if (packages.has('expo-location') && exp.harmony?.backgroundLocation) modes.push('location');
  if ((packages.has('expo-audio') || packages.has('expo-video')) && exp.harmony?.backgroundAudio)
    modes.push('audioPlayback');
  if (modes.length) {
    module.abilities[0].backgroundModes = modes;
    module.requestPermissions = [
      ...(module.requestPermissions ?? []),
      { name: 'ohos.permission.KEEP_BACKGROUND_RUNNING' },
    ];
    if (modes.includes('location')) {
      module.requestPermissions.push({
        name: 'ohos.permission.LOCATION_IN_BACKGROUND',
        reason: '$string:expo_background_location',
        usedScene: { abilities: ['EntryAbility'], when: 'always' },
      });
      const resources = path.join(ets, '../resources/base/element');
      fs.mkdirSync(resources, { recursive: true });
      fs.writeFileSync(
        path.join(resources, 'background.json'),
        JSON.stringify({
          string: [
            {
              name: 'expo_background_location',
              value: '在用户开启持续定位后，应用在后台继续获取位置',
            },
          ],
        })
      );
    }
  }
}
module.exports = configureHost;
