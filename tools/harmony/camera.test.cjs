// Execute the exported camera logic with frame and ScanKit doubles. No camera or device is used.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = (file) =>
  fs.readFileSync(
    path.resolve(
      __dirname,
      '../../packages/expo-camera/harmony/library/src/main/ets',
      file + '.ets'
    ),
    'utf8'
  );
const names = [
  'aztec',
  'codabar',
  'code39',
  'code93',
  'code128',
  'datamatrix',
  'ean8',
  'ean13',
  'itf14',
  'pdf417',
  'qr',
  'upc_a',
  'upc_e',
];
const scanTypes = Object.fromEntries(names.map((n, i) => [n.toUpperCase() + '_CODE', i + 1]));
scanTypes.ALL = 1001;
const qr = (text, x = 1) => ({
  scanType: 11,
  originalValue: text,
  cornerPoints: [
    { x, y: 0 },
    { x: x + 1, y: 1 },
  ],
});
class ExpoError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
function harness() {
  let now = 1000;
  let id = 0;
  const queue = new Map();
  const fixture = {
    released: 0,
    surfaceReads: 0,
    results: [],
    decoded: [],
    events: [],
    errors: [],
    format: 3,
    async frame() {
      assert.equal(queue.size, 1);
      const [key, task] = queue.entries().next().value;
      queue.delete(key);
      await task();
    },
    advance(ms) {
      now += ms;
    },
    get waiting() {
      return queue.size;
    },
    async read() {
      fixture.surfaceReads++;
      return {
        async getImageInfo() {
          return { size: { width: 4, height: 2 }, pixelFormat: fixture.format };
        },
        async convertPixelFormat(format) {
          assert.equal(format, 8);
          fixture.converted = true;
        },
        getPixelBytesNumber() {
          return 12;
        },
        async readPixelsToBuffer(buffer) {
          new Uint8Array(buffer).set([1, 2, 3, 4], 8);
        },
        async release() {
          fixture.released++;
        },
      };
    },
    async decode(frame, options) {
      fixture.decoded.push({ frame, options });
      return { scanResults: fixture.results };
    },
  };
  const services = {
    '@kit.ImageKit': {
      image: {
        PixelMapFormat: { NV21: 8, NV12: 9 },
        createPixelMapFromSurface: (id) => fixture.read(id),
      },
    },
    '@kit.ScanKit': {
      scanCore: { ScanType: scanTypes },
      detectBarcode: {
        ImageFormat: { NV21: 0 },
        decodeImage: (...params) => fixture.decode(...params),
        decode: async (_input, options) => {
          fixture.options = options;
          return fixture.results;
        },
      },
      scanBarcode: {
        startScanForResult: async (ability, options) => {
          assert.equal(ability, fixture.ability);
          fixture.options = options;
          return fixture.results[0];
        },
      },
    },
    '@kit.CameraKit': {},
    '@expo-rnoh/expo-modules-core': (() => {
      const coreDir = path.resolve(
        __dirname,
        '../../packages/expo-modules-core/harmony/library/src/main/ets'
      );
      const loadCoreFile = (file, deps) => {
        const text = fs.readFileSync(path.join(coreDir, file + '.ets'), 'utf8');
        const { outputText } = ts.transpileModule(text, {
          compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        });
        const out = {};
        Function('require', 'exports', outputText)((name) => deps[name], out);
        return out;
      };
      const shared = loadCoreFile('SharedObject', {});
      const base = loadCoreFile('ExpoModule', {
        '@kit.AbilityKit': {},
        './SharedObject': shared,
      });
      const dsl = loadCoreFile('ModuleDefinition', {
        '@kit.AbilityKit': {},
        './ExpoModule': base,
      });
      return { ...shared, ...base, ...dsl, ExpoPermissions: class {} };
    })(),
  };
  function load(file) {
    const { outputText } = ts.transpileModule(source(file), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const out = {};
    const runner = Function(
      'require',
      'exports',
      'setTimeout',
      'clearTimeout',
      'Date',
      'canIUse',
      outputText
    );
    runner(
      (name) => services[name],
      out,
      (fn) => {
        queue.set(++id, fn);
        return id;
      },
      (key) => queue.delete(key),
      { now: () => now },
      () => true
    );
    return out;
  }
  fixture.sdk = services['./CameraScanner'] = load('CameraScanner');
  fixture.ability = {};
  fixture.native = new (load('CameraModule').CameraModule)({
    ability: fixture.ability,
    emit: (name, data) => fixture.events.push({ name, data }),
    sendModuleEvent(mod, evt, data) {
      this.emit('expo:' + mod + ':' + evt, data);
    },
  });
  fixture.native.initializeModule();
  fixture.scanner = new fixture.sdk.CameraScanner();
  fixture.start = (types = []) =>
    fixture.scanner.start(
      'preview',
      types,
      (scan) => fixture.events.push(scan),
      (error) => fixture.errors.push(error)
    );
  return fixture;
}

test('camera exposes scanning props and the 13 public formats, filters file and system scans', async () => {
  const f = harness();
  const view = f.native.views.default;
  assert.equal(view.validAttributes.barcodeScannerEnabled, true);
  assert.equal(view.validAttributes.barcodeScannerSettings, true);
  assert.equal(view.directEventTypes.topBarcodeScanned.registrationName, 'onBarcodeScanned');
  assert.deepEqual(
    f.sdk.cameraScanTypes(names),
    names.map((_, i) => i + 1)
  );
  assert.deepEqual(f.sdk.cameraScanTypes([]), [1001]);
  assert.throws(() => f.sdk.cameraScanTypes(['unknown']), { code: 'ERR_CAMERA_BARCODE_TYPE' });
  f.results = names.map((text, i) => ({ ...qr(text), scanType: i + 1 }));
  const file = f.native.methods.get('scanFromURLAsync');
  assert.deepEqual(
    (await file(['sample', []])).map((item) => item.type),
    names
  );
  assert.deepEqual(
    (await file(['sample', ['qr', 'qr']])).map((item) => item.type),
    ['qr']
  );
  assert.deepEqual(f.options.scanTypes, [11]);
  await f.native.methods.get('launchScanner')([{ barcodeTypes: ['aztec'] }]);
  assert.deepEqual(f.options.scanTypes, [1]);
  assert.equal(f.options.enableAlbum, true);
  assert.equal(f.events[0].name, 'expo:ExpoCamera:onModernBarcodeScanned');
  assert.equal(f.events[0].data.type, 'aztec');
});

test('preview converts the frame in memory, scales bounds and filters unexpected barcode types', async () => {
  const f = harness();
  f.scanner.width = 200;
  f.scanner.height = 120;
  f.results = [qr('a'), { ...qr('b'), scanType: 5 }];
  f.start(['qr']);
  await f.frame();
  assert.equal(f.converted, true);
  assert.equal(f.released, 1);
  assert.equal(f.decoded[0].frame.format, 0);
  assert.equal(f.decoded[0].options.enableMultiMode, true);
  assert.deepEqual(f.decoded[0].options.scanTypes, [11]);
  assert.equal(f.events.length, 1);
  assert.deepEqual(f.events[0].bounds.origin, { x: 50, y: 0 });
  assert.deepEqual(f.events[0].bounds.size, { width: 50, height: 60 });
  assert.deepEqual(f.events[0].cornerPoints[1], { x: 100, y: 60 });
  f.format = 9;
  f.results = [{ ...qr('c'), scanCodeRect: { left: 0, top: 0, right: 3, bottom: 2 } }];
  await f.frame();
  assert.deepEqual([...new Uint8Array(f.decoded[1].frame.byteBuffer).slice(8)], [2, 1, 4, 3]);
  assert.deepEqual(f.events[1].bounds.size, { width: 150, height: 120 });
});

test('500 ms throttling ignores coordinate jitter but allows different data and formats', async () => {
  const f = harness();
  f.results = [qr('same')];
  f.start();
  await f.frame();
  f.start();
  f.advance(499);
  f.results = [qr('same', 2), qr('other'), { ...qr('same'), scanType: 5 }];
  await f.frame();
  assert.deepEqual(
    f.events.map((e) => [e.type, e.data]),
    [
      ['qr', 'same'],
      ['qr', 'other'],
      ['code128', 'same'],
    ]
  );
  f.advance(1);
  await f.frame();
  assert.equal(f.events.length, 4);
  f.scanner.stop();
  assert.equal(f.waiting, 0);
});

test('settings change and teardown suppress in-flight results; no simultaneous decode', async () => {
  const f = harness();
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  f.decode = async () => pending;
  f.start(['qr']);
  const first = f.frame();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(f.released, 1);
  f.start(['code128']);
  await f.frame();
  assert.equal(f.surfaceReads, 1);
  release({ scanResults: [qr('stale')] });
  await first;
  assert.equal(f.events.length, 0);
  assert.equal(f.waiting, 1);
  const final = f.frame();
  f.scanner.stop();
  await final;
  assert.equal(f.waiting, 0);
  assert.equal(f.released, 2);
  assert.equal(f.events.length, 0);
});

test('broken preview releases frames, reports a persistent failure once, then recovers', async () => {
  const f = harness();
  const read = f.read;
  f.read = async () => ({
    ...(await read()),
    async readPixelsToBuffer() {
      throw new Error('frame unavailable');
    },
  });
  f.start();
  for (let i = 0; i < 5; i++) await f.frame();
  assert.equal(f.released, 5);
  assert.equal(f.errors.length, 1);
  f.read = read;
  f.results = [qr('working')];
  await f.frame();
  assert.equal(f.events[0].data, 'working');
  f.scanner.stop();
  assert.equal(f.waiting, 0);
});
