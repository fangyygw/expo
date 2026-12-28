const assert = require('node:assert/strict');
const { test } = require('node:test');
const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const ts = require('typescript');
const { review, androidKeys, inventory } = require('./parity.cjs');
const { assessment, harmonySource, declarationReview } = require('./review.cjs');

function load(file, imports = {}, globals = {}) {
  const sourcePath = path.resolve(__dirname, '../../packages', file);
  const source = fs.readFileSync(
    fs.existsSync(sourcePath)
      ? sourcePath
      : path.resolve(
          __dirname,
          '../../apps/expo-example/node_modules',
          file.replace('/overlay/', '/')
        ),
    'utf8'
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  const resolve = (name) => {
    if (!Object.hasOwn(imports, name)) throw new Error('Unexpected dependency ' + name);
    return imports[name];
  };
  new Function('exports', 'require', ...Object.keys(globals), outputText)(
    exports,
    resolve,
    ...Object.values(globals)
  );
  return exports;
}

test('audit tracks named Android functions, constant stubs and explicit platform restrictions', () => {
  assert.deepEqual(
    [...androidKeys('Name("Example")\nAsyncFunction("ping")\nEvents("one","two")')],
    ['Example', 'ping', 'one', 'two']
  );
  assert.deepEqual(
    review(
      "function empty() {}\nfunction enabled() {return false;}\nthrow new UnavailabilityError('A','B');",
      'example.harmony.ts'
    )
      .map((x) => x.category)
      .sort(),
    ['受限分支', '固定返回', '空方法'].sort()
  );
  const rows = inventory();
  const root = path.resolve(__dirname, '../..');
  const packages = fs.globSync(['packages/*/package.json', 'packages/@expo/*/package.json'], {
    cwd: root,
  });
  assert.equal(rows.length, packages.length);
  for (const row of rows) {
    const groups = declarationReview(row.name, row.unresolved);
    assert.deepEqual(groups.flatMap((group) => group.keys).sort(), row.unresolved);
    assert.ok(!groups.some((group) => group.category === '待复核'), row.name);
  }
  assert.equal(new Set(rows.map((r) => r.name)).size, rows.length);
  assert.ok(!rows.find((r) => r.name === 'expo-video').unresolved.includes('audioTrack'));
  const findings = rows.flatMap((r) => r.findings);
  assert.ok(!findings.some((item) => item.file.includes('/e2e/')));
  assert.deepEqual(
    findings.filter((item) => harmonySource(item.file) && !assessment(item)),
    []
  );
  assert.equal(
    assessment({
      file: 'packages/test/harmony/ExpoModule.ets',
      detail: 'public update(): void {}',
    }),
    undefined
  );
  const cases = fs.globSync('apps/expo-example/src/*/cases/*.tsx', { cwd: root });
  assert.equal(
    rows.reduce((n, row) => n + (row.tests?.cases.length ?? 0), 0),
    cases.length
  );
});

function loadCore() {
  const shared = load('expo-modules-core/harmony/library/src/main/ets/SharedObject.ets', {});
  const args = load('expo-modules-core/harmony/library/src/main/ets/ExpoArgs.ets', {
    './SharedObject': { ExpoError: shared.ExpoError },
  });
  const types = load('expo-modules-core/harmony/library/src/main/ets/ExpoTypes.ets', {
    './ExpoArgs': args,
    './SharedObject': shared,
  });
  const base = load('expo-modules-core/harmony/library/src/main/ets/ExpoModule.ets', {
    '@kit.AbilityKit': {},
    './SharedObject': shared,
  });
  const dsl = load('expo-modules-core/harmony/library/src/main/ets/ModuleDefinition.ets', {
    '@kit.AbilityKit': {},
    './ExpoModule': base,
    './ExpoTypes': types,
  });
  return { ...shared, ...args, ...types, ...base, ...dsl };
}

test('ModuleDefinition event-name overloads, array/variadic Events/Props, named View, OnWant and OnURL', () => {
  const core = loadCore();
  const seen = [];
  const wants = [];
  const urls = [];
  class DemoModule extends core.Module {
    definition() {
      return core.ModuleDefinition(() => {
        core.Name('DemoDSL');
        core.Constant('version', () => 1);
        core.Constant('skipped', () => undefined);
        core.Events('eventA', 'eventB');
        core.Events(['eventC', 'eventD']);
        core.OnStartObserving('eventA', () => seen.push('start:A'));
        core.OnStopObserving('eventA', () => seen.push('stop:A'));
        core.OnStartObserving((event) => seen.push('start:*:' + event));
        core.OnStopObserving((event) => seen.push('stop:*:' + event));
        core.OnWant((want) => wants.push(want.uri));
        core.OnURL((url) => urls.push(url));
        core.View('CustomView', () => {
          core.Props('p1', 'p2');
          core.Props(['p3']);
          core.Events('onLoad');
          core.Events(['onError']);
          core.AsyncFunction('focus');
        });
      });
    }
  }
  const mod = new DemoModule({ ability: {}, emit() {}, registerFont() {} });
  const data = mod.definition();
  assert.deepEqual(data.events, ['eventA', 'eventB', 'eventC', 'eventD']);
  mod.initializeModule();
  assert.equal(mod.name, 'DemoDSL');
  assert.deepEqual(mod.constants, { version: 1 });
  assert.ok(mod.views.CustomView);
  assert.equal(mod.views.default, undefined);
  assert.deepEqual(mod.views.CustomView.commands, ['focus']);
  assert.equal(mod.views.CustomView.validAttributes.p1, true);
  assert.equal(mod.views.CustomView.validAttributes.p2, true);
  assert.equal(mod.views.CustomView.validAttributes.p3, true);
  assert.equal(mod.views.CustomView.directEventTypes.topLoad.registrationName, 'onLoad');
  assert.equal(mod.views.CustomView.directEventTypes.topError.registrationName, 'onError');
  mod.observe('eventA', true);
  mod.observe('eventB', true);
  mod.observe('eventB', false);
  mod.observe('eventA', false);
  assert.deepEqual(seen, [
    'start:A',
    'start:*:eventA',
    'start:*:eventB',
    'stop:*:eventB',
    'stop:A',
    'stop:*:eventA',
  ]);
  mod.onWant({ uri: 'demo://want' });
  mod.onURL('demo://url');
  assert.deepEqual(wants, ['demo://want']);
  assert.deepEqual(urls, ['demo://url']);
});

test('SharedObject, Class, Property DSL and shared ID allocation behave consistently', async () => {
  const core = loadCore();
  const events = [];
  let released = 0;
  let moduleProp = 'init';
  class Counter extends core.SharedObject {
    constructor(n) {
      super();
      this.value = n;
    }
    sharedObjectDidRelease() {
      released += 1;
    }
  }
  const ctx = new core.ExpoModuleContext({}, () => {}, () => {});
  ctx.emitSharedObjectEvent = (id, name, payload, hasPayload) => {
    events.push({ id, name, payload, hasPayload });
  };
  class DemoClassModule extends core.Module {
    definition() {
      return core.ModuleDefinition(() => {
        core.Name('DemoClass');
        core.Property(
          'dynamic',
          () => moduleProp,
          (args) => {
            moduleProp = args[0];
          }
        );
        core.Class('Counter', () => {
          core.Constructor((args) => new Counter(args[0]));
          core.Property(
            'value',
            (args) => args[0].value,
            (args) => {
              args[0].value = args[1];
            }
          );
          core.Function('inc', (args) => {
            args[0].value += args[1];
            return args[0].value;
          });
          core.AsyncFunction('incAsync', async (args) => {
            args[0].value += args[1];
            return args[0].value;
          });
          core.StaticFunction('make', (args) => new Counter(args[0] * 2));
        });
      });
    }
  }
  const mod = new DemoClassModule(ctx);
  mod.initializeModule();
  assert.equal(mod.properties.get('dynamic').getter([]), 'init');
  mod.properties.get('dynamic').setter(['next']);
  assert.equal(mod.properties.get('dynamic').getter([]), 'next');
  const cls = mod.classes.get('Counter');
  assert.ok(cls);
  const legacyId = ctx.resources.retain('legacy', {}, () => {});
  const instance = cls.constructorFn([5]);
  const meta = ctx.sharedObjects.register(instance, ctx, 'DemoClass', 'Counter');
  assert.notEqual(meta.objectId, legacyId);
  assert.equal(meta.moduleName, 'DemoClass');
  assert.equal(meta.className, 'Counter');
  assert.equal(cls.properties.get('value').getter([instance]), 5);
  cls.properties.get('value').setter([instance, 8]);
  assert.equal(cls.syncMethods.get('inc')([instance, 2]), 10);
  assert.equal(await cls.methods.get('incAsync')([instance, 3]), 13);
  const made = cls.staticSyncMethods.get('make')([4]);
  assert.equal(made.value, 8);
  instance.emit('ping', 99);
  instance.emit('bare');
  assert.deepEqual(events, [
    { id: meta.objectId, name: 'ping', payload: 99, hasPayload: true },
    { id: meta.objectId, name: 'bare', payload: null, hasPayload: false },
  ]);
  ctx.sharedObjects.delete(meta.objectId);
  assert.equal(released, 1);
  assert.equal(instance.sharedObjectId, 0);
  assert.throws(() => ctx.sharedObjects.get(meta.objectId), /ERR_SHARED_OBJECT_RELEASED|Unable to find/);
  ctx.resources.release(legacyId);
});

test('ExpoArgs helpers, sendModuleEvent routing and SharedObject view prop serialization', () => {
  const core = loadCore();
  const args = load('expo-modules-core/harmony/library/src/main/ets/ExpoArgs.ets', {
    './SharedObject': { ExpoError: core.ExpoError },
  });
  assert.equal(args.requireString(['hi'], 0, 'greeting'), 'hi');
  assert.equal(args.optionalString([null], 0, 'fallback'), 'fallback');
  assert.equal(args.requireNumber([42], 0, 'count'), 42);
  assert.equal(args.optionalNumber([], 0, 7), 7);
  assert.equal(args.requireBoolean([true], 0, 'flag'), true);
  assert.equal(args.optionalBoolean([undefined], 0, false), false);
  const full = Uint8Array.of(9, 10, 20, 30);
  const sub = args.requireBytes([full.subarray(1, 3)], 0, 'sub');
  assert.deepEqual([...sub], [10, 20]);
  const ab = Uint8Array.of(1, 2, 3).buffer;
  assert.deepEqual([...args.requireBytes([ab], 0, 'ab')], [1, 2, 3]);
  const i16 = Int16Array.of(258);
  assert.equal(args.requireBytes([i16], 0, 'i16').byteLength, 2);
  assert.deepEqual(args.optionalRecord([{ ok: true }], 0), { ok: true });
  assert.equal(args.optionalRecord([null], 0), null);
  assert.throws(() => args.requireString([123], 0, 's'), { code: 'ERR_INVALID_ARGUMENT' });
  assert.throws(() => args.requireNumber([Number.NaN], 0, 'n'), { code: 'ERR_INVALID_ARGUMENT' });
  assert.throws(() => args.requireBytes(['nope'], 0, 'b'), { code: 'ERR_INVALID_ARGUMENT' });
  assert.throws(() => args.optionalRecord([[1, 2]], 0), { code: 'ERR_INVALID_ARGUMENT' });

  // Declarative ExpoTypes converters + TypedFunction / RecordSchema / Either / Enumerable
  const modeEnum = core.EnumerableType('Mode', new Map([['fast', 1], ['slow', 2]]));
  assert.equal(modeEnum.convert('fast', 'mode'), 1);
  assert.throws(() => modeEnum.convert('warp', 'mode'), { code: 'ERR_INVALID_ARGUMENT', message: /mode/ });
  const codeEnum = core.NumericEnumerableType('Code', new Map([[10, 'ten']]));
  assert.equal(codeEnum.convert(10, 'code'), 'ten');
  const either = core.EitherType(core.StringType, core.IntType);
  assert.equal(either.convert('abc', 'e').isFirst(), true);
  assert.equal(either.convert(5, 'e').second(), 5);
  assert.throws(() => either.convert(1.5, 'e'), { code: 'ERR_INVALID_ARGUMENT' });
  const either3 = core.EitherOfThreeType(core.BooleanType, core.StringType, core.NumberType);
  assert.equal(either3.convert(42, 'e3').isThird(), true);
  assert.equal(either3.convert(42, 'e3').third(), 42);
  const schema = new core.RecordSchema(() => ({ name: '', retries: 3, tag: null }))
    .field('name', core.StringType, (t, v) => { t.name = v; }, true)
    .field('retries', core.OptionalType(core.IntType, 3), (t, v) => { t.retries = v; })
    .field('tag', core.NullableType(core.StringType), (t, v) => { t.tag = v; });
  assert.deepEqual(schema.convert({ name: 'job', tag: null }, 'opts'), { name: 'job', retries: 3, tag: null });
  assert.throws(() => schema.convert({ retries: 2 }, 'opts'), { message: /opts\.name/ });
  assert.throws(() => schema.convert({ name: 'job', retries: 1.2 }, 'opts'), { message: /opts\.retries/ });

  const legacyEvents = [];
  const directEvents = [];
  const ctx = new core.ExpoModuleContext(
    {},
    (topic, payload) => legacyEvents.push({ topic, payload }),
    () => {}
  );
  class TypedDemo extends core.Module {
    definition() {
      return core.ModuleDefinition(() => {
        core.Name('TypedDemo');
        core.TypedFunction2('scale', core.StringType, core.IntType, (label, n) => `${label}:${n}`);
        core.OnAppBecomesActive(() => {});
      });
    }
  }
  const td = new TypedDemo(ctx);
  td.initializeModule();
  assert.equal(td.syncMethods.get('scale')(['x', 4]), 'x:4');
  assert.throws(() => td.syncMethods.get('scale')(['x', 1.5]), { code: 'ERR_INVALID_ARGUMENT' });
  ctx.sendModuleEvent('FileSystem', 'changed', { p: 1 });
  assert.deepEqual(legacyEvents, [{ topic: 'expo:FileSystem:changed', payload: { p: 1 } }]);
  ctx.emitModuleEvent = (mod, evt, payload) => directEvents.push({ mod, evt, payload });
  ctx.sendModuleEvent('FileSystem', 'changed', { p: 2 });
  assert.equal(legacyEvents.length, 1);
  assert.deepEqual(directEvents, [{ mod: 'FileSystem', evt: 'changed', payload: { p: 2 } }]);

  const adapterSource = fs.readFileSync(
    path.resolve(
      __dirname,
      '../../packages/expo-modules-core/overlay/src/NativeViewManagerAdapter.harmony.tsx'
    ),
    'utf8'
  );
  const { outputText } = ts.transpileModule(adapterSource, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const adapterExports = {};
  const reactStub = {
    forwardRef: (fn) => fn,
    useRef: (v) => ({ current: v }),
    useImperativeHandle: () => {},
  };
  const rnStub = {
    requireNativeComponent: () => () => null,
    View: () => null,
    StyleSheet: { absoluteFill: {} },
  };
  new Function('exports', 'require', outputText)(adapterExports, (name) => {
    if (name === 'react' || name === 'react/jsx-runtime') return reactStub;
    if (name === 'react-native') return rnStub;
    if (name === './ensureNativeModulesAreInstalled')
      return { ensureNativeModulesAreInstalled: () => {} };
    throw new Error('Unexpected import ' + name);
  });
  const shared = {
    __expo_shared_object_id__: 7,
    toJSON() {
      return { leaked: true };
    },
  };
  assert.equal(
    JSON.stringify(
      adapterExports.serializePropValue({
        player: shared,
        nested: [shared, { x: 1, fn: () => {} }],
      })
    ),
    '{"player":7,"nested":[7,{"x":1}]}'
  );
});

test('font unload releases only owned families and keeps failed releases queryable', async () => {
  const fonts = new Set(['Host']);
  let fail = true;
  const collection = {
    loadFontSync(name, uri) {
      assert.match(uri, /^file:\/\/\/.+\.ttf$/);
      assert.ok(!fonts.has(name));
    },
    unloadFontSync(name) {
      if (fail) throw new Error('busy');
      assert.ok(fonts.delete(name));
    },
  };
  const core = loadCore();
  const { FontLoaderModule } = load('expo-font/harmony/library/src/main/ets/FontLoaderModule.ets', {
    '@kit.ArkTS': { util: { TextDecoder: { create: () => new TextDecoder() } } },
    '@kit.ArkGraphics2D': { text: { FontCollection: { getGlobalInstance: () => collection } } },
    '@kit.CoreFileKit': {
      fileIo: { access: () => true, stat: () => ({ size: 2048, isFile: () => true }) },
    },
    '@expo-rnoh/expo-modules-core': core,
  });
  const module = new FontLoaderModule({
    ability: {
      resourceManager: {
        getRawFileContentSync() {
          throw new Error('No bundled fonts in this fixture');
        },
      },
    },
    registerFont: (name) => fonts.add(name),
  });
  module.initializeModule();
  const run = (op, ...args) => module.methods.get(op)(args);
  const list = module.syncMethods.get('getLoadedFonts');
  await run('loadAsync', 'A', '/a.ttf');
  await run('loadAsync', 'B', '/b.ttf');
  await run('unloadAsync', 'Host');
  await assert.rejects(run('unloadAsync', 'A'), /busy/);
  assert.deepEqual(list(), ['A', 'B']);
  fail = false;
  await run('unloadAsync', 'A');
  assert.deepEqual(list(), ['B']);
  await run('loadAsync', 'A', '/c.ttf');
  await run('unloadAllAsync');
  assert.deepEqual(list(), []);
  assert.deepEqual([...fonts], ['Host']);
});

test('image cache promotes hits, evicts by count and cost, and does not retain oversized entries', () => {
  const { ImageMemoryCache } = load('expo-image/overlay/src/utils/harmonyCache.ts');
  const cache = new ImageMemoryCache();
  cache.configure({ maxMemoryCount: 2 });
  cache.put('a', 'A', 4, 4);
  cache.put('b', 'B', 4, 4);
  assert.equal(cache.get('a'), 'A');
  cache.put('c', 'C', 4, 4);
  assert.equal(cache.get('b'), undefined);
  cache.configure({ maxMemoryCost: 64 });
  assert.equal(cache.get('c'), 'C');
  assert.equal(cache.get('a'), undefined);
  cache.put('big', 'D', 5, 5);
  assert.equal(cache.get('big'), undefined);
  cache.clear();
  assert.equal(cache.get('c'), undefined);
});

test('BlurHash DC and basis quantization match opaque primary colors and validate component limits', () => {
  const base = 'expo-image/overlay/src/utils/blurhash/';
  const deps = { './base83': load(base + 'base83.ts'), './utils': load(base + 'utils.ts') };
  const { encodeBlurhash, encodeThumbhash } = load(
    'expo-image/harmony/library/src/main/ets/ImageHashEncoder.ets',
    {
      '@kit.ArkTS': {
        util: {
          Base64Helper: class {
            encodeToStringSync(bytes) {
              return Buffer.from(bytes).toString('base64');
            }
          },
        },
      },
    }
  );
  const { default: decode } = load(base + 'decode.ts', {
    ...deps,
    './error': load(base + 'error.ts'),
  });
  const pixel = new Uint8Array([255, 0, 0, 255]);
  assert.equal(encodeBlurhash(new Uint8Array([0, 0, 0, 255]), 1, 1, 1, 1), '000000');
  assert.deepEqual([...decode(encodeBlurhash(pixel, 1, 1, 1, 1), 1, 1)], [...pixel]);
  assert.equal(encodeBlurhash(pixel, 1, 1, 4, 3).length, 28);
  assert.throws(() => encodeBlurhash(pixel, 1, 1, 0, 3), RangeError);
  assert.throws(() => encodeBlurhash(pixel, 1, 1, 3, 10), RangeError);
  assert.ok(encodeThumbhash(1, 1, pixel).length >= 8);
  assert.throws(() => encodeThumbhash(101, 1, new Uint8Array(101 * 4)), RangeError);
});

test('remote-only libSQL stream serializes requests, round-trips mixed values, resets without replaying and closes', async (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  let baton = null;
  let n = 0;
  const wire = async (url, opts) => {
    if (opts.method === 'GET') {
      assert.equal(url, 'https://db.example.invalid/v3');
      return { ok: false, status: 404 };
    }
    assert.equal(url, 'https://db.example.invalid/v2/pipeline');
    const request = JSON.parse(opts.body);
    assert.equal(request.baton, baton);
    const entry = request.requests[0];
    const { type } = entry;
    let result = {};
    if (type === 'sequence') db.exec(entry.sql);
    else if (type === 'describe')
      result.cols = db
        .prepare(entry.sql)
        .columns()
        .map((c) => ({ name: c.name }));
    else if (type === 'execute') {
      const { sql, args, named_args } = entry.stmt;
      const read = (v) =>
        v.type === 'null'
          ? null
          : v.type === 'integer'
            ? Number(v.value)
            : v.type === 'blob'
              ? Buffer.from(v.base64, 'base64')
              : v.value;
      const encode = (v) =>
        v === null
          ? { type: 'null' }
          : v instanceof Uint8Array
            ? { type: 'blob', base64: Buffer.from(v).toString('base64') }
            : typeof v === 'number'
              ? Number.isInteger(v)
                ? { type: 'integer', value: String(v) }
                : { type: 'float', value: v }
              : { type: 'text', value: v };
      const params = args
        ? args.map(read)
        : [Object.fromEntries(named_args.map((x) => [x.name, read(x.value)]))];
      const st = db.prepare(sql);
      st.setReturnArrays(true);
      const cols = st.columns().map((c) => ({ name: c.name }));
      if (cols.length)
        result = {
          cols,
          rows: st.all(...params).map((row) => row.map(encode)),
          affected_row_count: 0,
        };
      else {
        const insert = st.run(...params);
        result = {
          cols,
          rows: [],
          last_insert_rowid: String(insert.lastInsertRowid),
          affected_row_count: insert.changes,
        };
      }
    } else assert.equal(type, 'close');
    baton = type === 'close' ? null : 'cursor-' + ++n;
    const body = { baton, results: [{ type: 'ok', response: { type, result } }] };
    return { ok: true, json: async () => body };
  };
  const remote = load('expo-sqlite/overlay/src/HarmonyRemote.ts', {}, { fetch: wire });
  const { default: module } = load('expo-sqlite/overlay/src/ExpoSQLite.harmony.ts', {
    './HarmonyRemote': remote,
    expo: {
      EventEmitter: class {},
      SharedObject: class {},
      requireNativeModule: () => ({
        __sqliteInvoke() {
          throw new Error('Unexpected native operation');
        },
      }),
    },
  });
  const conn = new module.NativeDatabase(':memory:', {
    libSQLUrl: 'libsql://db.example.invalid',
    libSQLRemoteOnly: true,
  });
  await conn.initAsync();
  await conn.execAsync('CREATE TABLE x(label TEXT, payload BLOB, v REAL);');
  const write = await conn.prepareAsync(
    new module.NativeStatement(),
    'INSERT INTO x VALUES(?,?,?)'
  );
  const result = await write.runAsync(
    conn,
    { 0: '测试', 2: 0.5 },
    { 1: new Uint8Array([0, 255]) },
    true
  );
  assert.equal(result.lastInsertRowId, 1);
  assert.equal(result.changes, 1);
  await conn.execAsync('BEGIN');
  assert.equal(await conn.isInTransactionAsync(), true);
  await write.runAsync(conn, { 0: 'discard', 1: null, 2: 3 }, {}, true);
  await conn.execAsync('ROLLBACK');
  assert.equal(await conn.isInTransactionAsync(), false);
  const read = await conn.prepareAsync(
    new module.NativeStatement(),
    'SELECT * FROM x WHERE label=$label'
  );
  assert.deepEqual(await read.getColumnNamesAsync(), ['label', 'payload', 'v']);
  const rows = await read.runAsync(conn, { $label: '测试' }, {}, false);
  assert.deepEqual(rows.firstRowValues, ['测试', new Uint8Array([0, 255]).buffer, 0.5]);
  assert.equal(await read.stepAsync(conn), null);
  const calls = n;
  await read.resetAsync(conn);
  assert.deepEqual(await read.getAllAsync(conn), [rows.firstRowValues]);
  assert.equal(calls, n);
  await read.finalizeAsync(conn);
  await assert.rejects(read.stepAsync(conn), /finalized/);
  await Promise.all([conn.execAsync('SELECT 1'), conn.execAsync('SELECT 2')]);
  await conn.closeAsync();
  assert.equal(baton, null);
  await assert.rejects(conn.execAsync('SELECT 3'), /closed/);
});
test('libSQL transport does not retry an ambiguous write or fall back to a local database', async () => {
  let count = 0;
  const { HarmonyRemote } = load(
    'expo-sqlite/overlay/src/HarmonyRemote.ts',
    {},
    {
      fetch: async (_url, options) => {
        if (options.method === 'GET') return { ok: true };
        count++;
        throw new Error('Disconnected');
      },
    }
  );
  assert.throws(() => new HarmonyRemote('http://db.example.invalid', ''), /https/);
  const remote = new HarmonyRemote('https://db.example.invalid', '');
  await assert.rejects(remote.exec('INSERT INTO test VALUES(1)'), /Disconnected/);
  await assert.rejects(remote.exec('INSERT INTO test VALUES(2)'), /closed/);
  assert.equal(count, 1);
});

test('Hrana v3 reads the server transaction state even for nested savepoints', async () => {
  let commits = 0;
  let requests = 0;
  const wire = async (url, options) => {
    if (options.method === 'GET') return { ok: true };
    assert.equal(url, 'https://db.example.invalid/v3/pipeline');
    const { baton, requests: batch } = JSON.parse(options.body);
    assert.equal(baton, requests === 0 ? null : String(requests));
    requests++;
    const { type, sql } = batch[0];
    if (type === 'sequence') commits += sql.startsWith('SAVEPOINT') ? 1 : -1;
    const response = type === 'get_autocommit' ? { type, is_autocommit: !commits } : { type };
    return {
      ok: true,
      json: async () => ({
        baton: type === 'close' ? null : String(requests),
        results: [{ type: 'ok', response }],
      }),
    };
  };
  const { HarmonyRemote } = load('expo-sqlite/overlay/src/HarmonyRemote.ts', {}, { fetch: wire });
  const remote = new HarmonyRemote('libsql://db.example.invalid', '');
  await remote.exec('SAVEPOINT s');
  assert.equal(await remote.transactionState(), true);
  await remote.exec('RELEASE s');
  assert.equal(await remote.transactionState(), false);
  await remote.close();
  assert.equal(requests, 5);
});

test('copy failure and symbolic links leave the previous directory intact and clean up staging', async (t) => {
  const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'expo-copy-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const source = path.join(temp, 'src');
  const target = path.join(temp, 'dst');
  fs.mkdirSync(source);
  fs.mkdirSync(target);
  fs.writeFileSync(path.join(source, 'file'), 'data');
  fs.writeFileSync(path.join(target, 'old'), 'original');
  const fileIo = {
    ...fs,
    accessSync: fs.existsSync,
    listFileSync: fs.readdirSync,
    mkdtempSync: (prefix) => fs.mkdtempSync(prefix.slice(0, -6)),
    rmdirSync: (name) => fs.rmSync(name, { recursive: true }),
    copyFile: async () => {
      throw new Error('Simulated I/O failure');
    },
  };
  class ExpoError extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  }
  const { CopyOperation } = load(
    'expo-file-system/harmony/library/src/main/ets/CopyOperation.ets',
    {
      '@kit.CoreFileKit': { fileIo },
      '@expo-rnoh/expo-modules-core': { ExpoError },
      './BundleAssets': { isAsset: () => false },
    }
  );
  const copy = () => new CopyOperation({}, source, target, true);
  const checkPrevious = () => {
    assert.deepEqual(fs.readdirSync(temp).sort(), ['dst', 'src']);
    assert.equal(fs.readFileSync(path.join(target, 'old'), 'utf8'), 'original');
  };
  await assert.rejects(copy().copy(), /I\/O failure/);
  checkPrevious();
  const rename = fs.renameSync;
  fileIo.renameSync = (from, to) => {
    if (from.endsWith('/copy')) throw new Error('Cannot promote');
    rename(from, to);
  };
  assert.throws(() => copy().copySync(), /Cannot promote/);
  checkPrevious();
  fileIo.renameSync = rename;
  fs.symlinkSync(target, path.join(source, 'link'));
  assert.throws(() => copy().copySync(), { code: 'ERR_FILE_TYPE' });
  checkPrevious();
  fs.unlinkSync(path.join(source, 'link'));
  copy().copySync();
  assert.deepEqual(fs.readdirSync(target), ['file']);
  assert.equal(fs.readFileSync(path.join(source, 'file'), 'utf8'), 'data');
});

test('matches Android source area and positions cover/contain frames including signed overflow', () => {
  const { selectSource, imageFrame } = load('expo-image/overlay/src/utils/harmonyLayout.ts');
  const small = { width: 120, height: 80 },
    large = { width: 300, height: 200 };
  assert.equal(selectSource([small, large], small, 2.5), large);
  assert.equal(selectSource([small, large], small, 1), small);
  assert.equal(selectSource([small, large], { width: 0, height: 0 }, 2.5), undefined);
  assert.deepEqual(
    imageFrame({ width: 100, height: 100 }, { width: 200, height: 100 }, 'cover', { right: 0 }),
    { position: 'absolute', width: 200, height: 100, top: 0, left: -100 }
  );
  assert.equal(
    imageFrame({ width: 100, height: 100 }, { width: 200, height: 100 }, 'contain', {
      bottom: '20%',
    }).top,
    40
  );
  assert.equal(
    imageFrame({ width: 100, height: 100 }, { width: 10, height: 10 }, 'scale-down').width,
    10
  );
});

test('track selection is confirmed by native updates, never carried over to a new source', async () => {
  const commands = [];
  const events = [];
  let update;
  class NativePlayer {
    __expo_shared_object_id__ = 1;
    addListener(name, fn) {
      if (name === '__playerUpdate') update = fn;
      return {
        remove() {
          if (name === '__playerUpdate') update = undefined;
        },
      };
    }
    emit(name, payload) {
      events.push([name, payload]);
    }
    command(...args) {
      commands.push(args);
    }
    async load() {}
    async setPlaybackSession() {}
    release() {}
  }
  const { createHarmonyPlayerBase } = load('expo-modules-core/overlay/src/HarmonyPlayer.ts', {
    './requireNativeModule': {
      requireNativeModule: () => ({
        NativePlayer,
      }),
    },
  });
  const HarmonyPlayer = createHarmonyPlayerBase('ExpoVideo');
  const player = new HarmonyPlayer('ExpoVideo', null);
  const track = (id, language, selected) => ({ id, language, label: language, selected });
  const original = {
    state: 'prepared',
    duration: 3,
    position: 0,
    width: 640,
    height: 480,
    audioTracks: [track('1', 'en', true), track('2', 'zh', false)],
    subtitleTracks: [track('3', 'zh', false)],
  };
  update(original);
  assert.equal(player.audioTrack.language, 'en');
  assert.equal(player.subtitleTrack, null);
  assert.equal(events.find((e) => e[0] === 'sourceLoad')[1].availableAudioTracks.length, 2);
  player.audioTrack = player.availableAudioTracks[1];
  player.subtitleTrack = player.availableSubtitleTracks[0];
  assert.deepEqual(commands, [
    ['audioTrack', 2],
    ['subtitleTrack', 3],
  ]);
  assert.equal(player.audioTrack.language, 'en');
  update({
    ...original,
    state: 'tracks',
    audioTracks: [track('1', 'en', false), track('2', 'zh', true)],
    subtitleTracks: [track('3', 'zh', true)],
  });
  assert.equal(player.audioTrack.language, 'zh');
  assert.equal(player.subtitleTrack.id, '3');
  player.subtitleTrack = null;
  assert.deepEqual(commands.at(-1), ['subtitleTrack', -1]);
  assert.throws(() => {
    player.audioTrack = { id: '9' };
  }, /does not belong/);
  await player.replaceAsync(null);
  assert.equal(player.audioTrack, null);
  assert.deepEqual(player.availableSubtitleTracks, []);
  player.release();
  assert.equal(update, undefined);
});

test('DeviceModule.isRootedExperimentalAsync maps SafetyDetect local integrity and availability errors', async () => {
  const core = loadCore();
  const deviceInfo = {
    deviceType: 'phone',
    productModel: 'TestPhone',
    brand: 'HUAWEI',
    hardwareModel: 'HW',
    versionId: 'v1',
    buildRootHash: 'hash',
    abiList: 'arm64-v8a',
    manufacture: 'HUAWEI',
    productSeries: 'Test',
    marketName: 'Test Phone',
    osFullName: 'HarmonyOS 5.1',
    displayVersion: '5.1.0',
    buildVersion: 1,
    sdkApiVersion: 21,
  };
  let safetyCap = true;
  let integrityHandler = async () => JSON.stringify({ basicIntegrity: true });

  const device = load(
    'expo-device/harmony/library/src/main/ets/DeviceModule.ets',
    {
      '@expo-rnoh/expo-modules-core': core,
      '@kit.PerformanceAnalysisKit': {
        hidebug: {
          getSystemMemInfo: () => ({ totalMem: 8192 }),
          getAppMemoryLimit: () => ({ rssLimit: 1024 }),
        },
      },
      '@kit.BasicServicesKit': {
        deviceInfo,
        settings: {
          general: { DEVICE_NAME: 'device_name' },
          domainName: { USER_PROPERTY: 'USER_PROPERTY' },
          getValueSync: () => '',
        },
        systemDateTime: {
          TimeType: { STARTUP: 0 },
          getUptime: () => 1000,
        },
      },
      '@kit.DeviceSecurityKit': {
        safetyDetect: {
          checkSysIntegrityOnLocal: () => integrityHandler(),
        },
      },
    },
    {
      canIUse: (cap) => (cap === 'SystemCapability.Security.SafetyDetect' ? safetyCap : true),
    }
  );

  // Direct parser coverage
  assert.equal(device.parseLocalSysIntegrityRooted(JSON.stringify({ basicIntegrity: true })), false);
  assert.equal(
    device.parseLocalSysIntegrityRooted(JSON.stringify({ basicIntegrity: false, detail: ['jailbreak'] })),
    true
  );
  assert.equal(
    device.parseLocalSysIntegrityRooted(JSON.stringify({ basicIntegrity: false, detail: ['unlock'] })),
    true
  );
  assert.equal(
    device.parseLocalSysIntegrityRooted(JSON.stringify({ basicIntegrity: false, detail: ['attack'] })),
    true
  );
  assert.equal(
    device.parseLocalSysIntegrityRooted(
      JSON.stringify({ basicIntegrity: false, detail: ['emulator', 'jailbreak'] })
    ),
    true
  );
  assert.equal(
    device.parseLocalSysIntegrityRooted(JSON.stringify({ basicIntegrity: false })),
    true
  );
  assert.equal(
    device.parseLocalSysIntegrityRooted(JSON.stringify({ basicIntegrity: false, detail: ['emulator'] })),
    false
  );

  const mod = new device.DeviceModule({ ability: {}, emit() {}, registerFont() {} });
  mod.initializeModule();
  const isRooted = mod.methods.get('isRootedExperimentalAsync');
  assert.ok(isRooted, 'isRootedExperimentalAsync must be registered');

  assert.equal(await isRooted([]), false);

  integrityHandler = async () => JSON.stringify({ basicIntegrity: false, detail: ['jailbreak'] });
  assert.equal(await isRooted([]), true);

  integrityHandler = async () => JSON.stringify({ basicIntegrity: false, detail: ['emulator'] });
  assert.equal(await isRooted([]), false);

  // Missing capability / API < 18 -> ERR_UNAVAILABLE
  safetyCap = false;
  await assert.rejects(
    () => isRooted([]),
    (err) => err instanceof core.ExpoError && err.code === 'ERR_UNAVAILABLE'
  );
  safetyCap = true;

  deviceInfo.sdkApiVersion = 17;
  await assert.rejects(
    () => isRooted([]),
    (err) => err instanceof core.ExpoError && err.code === 'ERR_UNAVAILABLE'
  );
  deviceInfo.sdkApiVersion = 21;

  // AGC / capability / unsupported native error codes -> ERR_UNAVAILABLE with code
  for (const code of [1010800004, 201, 801]) {
    integrityHandler = async () => {
      throw Object.assign(new Error('mock ' + code), { code });
    };
    await assert.rejects(
      () => isRooted([]),
      (err) =>
        err instanceof core.ExpoError &&
        err.code === 'ERR_UNAVAILABLE' &&
        err.message.includes('code=' + code)
    );
  }

  // Transient error / invalid JSON / missing basicIntegrity -> ERR_DEVICE_ROOT_CHECK
  integrityHandler = async () => {
    throw Object.assign(new Error('timeout'), { code: 1010800007 });
  };
  await assert.rejects(
    () => isRooted([]),
    (err) => err instanceof core.ExpoError && err.code === 'ERR_DEVICE_ROOT_CHECK'
  );

  integrityHandler = async () => '{bad json';
  await assert.rejects(
    () => isRooted([]),
    (err) => err instanceof core.ExpoError && err.code === 'ERR_DEVICE_ROOT_CHECK'
  );

  integrityHandler = async () => JSON.stringify({ detail: [] });
  await assert.rejects(
    () => isRooted([]),
    (err) => err instanceof core.ExpoError && err.code === 'ERR_DEVICE_ROOT_CHECK'
  );
});
