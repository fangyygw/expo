// Run directly with Node. Verify the direct JSI ArrayBuffer transport and validation independently of a device EGL driver.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { compileFunction } = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const nativeRoot = path.resolve(__dirname, '../../../harmony/library/src/main');
function load(file, imports) {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const out = {};
  compileFunction(js, ['require', 'exports'], { filename: file })((key) => imports[key], out);
  return out;
}

function requireBytes(args, index) {
  const value = args[index];
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  throw new Error('Expected binary buffer');
}

function setup(t) {
  const data = {};
  const coreDir = path.resolve(
    __dirname,
    '../../../../expo-modules-core/harmony/library/src/main/ets'
  );
  const coreShared = load(path.join(coreDir, 'SharedObject.ets'), {});
  const coreBase = load(path.join(coreDir, 'ExpoModule.ets'), {
    '@kit.AbilityKit': {},
    './SharedObject': coreShared,
  });
  const coreDsl = load(path.join(coreDir, 'ModuleDefinition.ets'), {
    '@kit.AbilityKit': {},
    './ExpoModule': coreBase,
  });
  const { GLModule } = load(path.join(nativeRoot, 'ets/GLModule.ets'), {
    '@expo-rnoh/expo-modules-core': { ...coreShared, ...coreBase, ...coreDsl, requireBytes },
    '@kit.ImageKit': {
      image: {
        PixelMapFormat: { RGBA_8888: 3 },
        async createPixelMap(input, options) {
          data.bytes = Buffer.from(input);
          return {
            options,
            async release() {
              data.released = true;
            },
          };
        },
      },
    },
    '@expo-rnoh/expo-image-loader': {
      ImageLoader: {
        async save(ctx, pixelMap, options) {
          data.format = options.format;
          if (data.failSave) throw new Error('codec failed');
          return { ...pixelMap.options.size, uri: 'file:///image' };
        },
      },
    },
  });
  const module = new GLModule({});
  module.initializeModule();
  const native = Object.fromEntries(
    Array.from(module.methods, ([key, method]) => [key, (...args) => method(args)])
  );
  const original = { id: 77 },
    other = { id: 10 };
  const gl = {
    READ_FRAMEBUFFER_BINDING: 36010,
    READ_FRAMEBUFFER: 36008,
    drawingBufferWidth: 256,
    drawingBufferHeight: 256,
    getParameter(name) {
      assert.equal(name, 36010);
      return original;
    },
    bindFramebuffer(target, handle) {
      assert.equal(target, 36008);
      data.read = handle;
    },
  };
  const priorContexts = globalThis.__EXGLContexts;
  const priorExpo = globalThis.expo;
  globalThis.expo = {
    ...(priorExpo || {}),
    __glInvoke(op, params) {
      if (op === 'create') {
        globalThis.__EXGLContexts = { 12: gl };
        return { context: {}, id: 12 };
      }
      if (op === 'destroy') return true;
      assert.equal(op, 'readFrame');
      data.frame = params;
      assert.equal(data.read, other);
      if (data.failRead) throw new Error('read failed');
      const buf = new ArrayBuffer(params.width * params.height * 4);
      new Uint8Array(buf).fill(0x42);
      return buf;
    },
  };
  t.after(() => {
    globalThis.__EXGLContexts = priorContexts;
    globalThis.expo = priorExpo;
  });
  const api = load(path.join(__dirname, '../GLBindings.harmony.ts'), {
    'expo-modules-core': { requireNativeModule: () => native },
  }).default;
  api.createSurface('');
  return { api, native, data, other, original };
}

test('snapshot transfers ArrayBuffer directly, restores read binding, and releases the PixelMap', async (t) => {
  const { api, data, other, original } = setup(t);
  const res = await api.takeSnapshotAsync(12, { format: 'png', framebuffer: other, flip: true });
  assert.equal(data.read, original);
  assert.equal(data.frame.flip, true);
  assert.equal(data.format, 'png');
  assert.equal(res.uri, res.localUri);
  assert.deepEqual(data.bytes, Buffer.alloc(256 * 256 * 4, 0x42));
  assert.equal(data.released, true);
});

test('failures still restore the previous framebuffer and release the PixelMap', async (t) => {
  const { api, data, other, original } = setup(t);
  data.failRead = true;
  await assert.rejects(api.takeSnapshotAsync(12, { framebuffer: other }), /read failed/);
  assert.equal(data.read, original);
  data.failRead = false;
  data.failSave = true;
  await assert.rejects(api.takeSnapshotAsync(12, { framebuffer: other }), /codec failed/);
  assert.equal(data.released, true);
});

test('invalid geometry, oversized dimensions, and wrong pixel byte lengths are rejected', async (t) => {
  const { api, native } = setup(t);
  await assert.rejects(
    api.takeSnapshotAsync(12, { rect: { x: -1, y: 0, width: 1, height: 1 } }),
    RangeError
  );
  await assert.rejects(api.takeSnapshotAsync(12, { compress: NaN }), RangeError);
  await assert.rejects(native.saveFrame(8192, 8192, new ArrayBuffer(4), {}), {
    code: 'ERR_GL_FRAME_SIZE',
  });
  await assert.rejects(native.saveFrame(2, 2, new ArrayBuffer(4), {}), {
    code: 'ERR_GL_FRAME_DATA',
  });
  await assert.rejects(native.saveFrame(1, 1, new ArrayBuffer(8), {}), {
    code: 'ERR_GL_FRAME_DATA',
  });
});

test('EXGLImageUtils strips HarmonyOS bundle authority from file:// URIs', () => {
  const imageUtils = fs.readFileSync(
    path.resolve(__dirname, '../../../common/EXGLImageUtils.cpp'),
    'utf8'
  );
  assert.match(imageUtils, /#ifdef __OHOS__[\s\S]*std::strchr\(pathStart, '\/'\)/);
});
