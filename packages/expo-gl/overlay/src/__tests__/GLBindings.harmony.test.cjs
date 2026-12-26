// Run directly with Node. Verify the native encoder and transport independently of a device EGL driver.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { compileFunction } = require('node:vm');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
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

test('native encoder preserves every byte across a full 192 KiB block and padded tails', (t) => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'gl-encode-'));
  t.after(() => fs.rmSync(temp, { force: true, recursive: true }));
  const cpp = fs.readFileSync(path.join(nativeRoot, 'cpp/ExpoGL.cpp'), 'utf8');
  const source = cpp.slice(
    cpp.indexOf('constexpr size_t kChunkSize'),
    cpp.indexOf('GLint dimension(')
  );
  fs.writeFileSync(
    path.join(temp, 'test.cpp'),
    [
      '#include <algorithm>',
      '#include <iostream>',
      '#include <string>',
      '#include <vector>',
      '#include <cstdint>',
      source,
      'int main(int argc,char** argv){Frame f(std::stoul(argv[1]));',
      'for (size_t i=0;i<f.pixels.size();++i) f.pixels[i]=i%251;',
      'for(;;){auto s=f.next();if(s.empty())break;std::cout<<s<<std::endl;} }',
    ].join('\n')
  );
  execFileSync('c++', ['-std=c++17', 'test.cpp', '-o', 'sample'], { cwd: temp });
  for (const count of [1, 2, 3, 4, 192 * 1024, 192 * 1024 + 1, 256 * 256 * 4]) {
    const encoded = execFileSync(path.join(temp, 'sample'), [String(count)], { encoding: 'utf8' });
    const chunks = encoded.trim().split('\n');
    assert.ok(chunks.every((x) => x.length <= 256 * 1024));
    const pixels = Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64')));
    assert.deepEqual(pixels, Buffer.from(Array.from({ length: count }, (_, i) => i % 251)));
  }
});

function setup(t) {
  const data = {};
  const coreDir = path.resolve(
    __dirname,
    '../../../../expo-modules-core/harmony/library/src/main/ets'
  );
  const coreBase = load(path.join(coreDir, 'ExpoModule.ets'), { '@kit.AbilityKit': {} });
  const coreDsl = load(path.join(coreDir, 'ModuleDefinition.ets'), {
    '@kit.AbilityKit': {},
    './ExpoModule': coreBase,
  });
  const { GLModule } = load(path.join(nativeRoot, 'ets/GLModule.ets'), {
    '@expo-rnoh/expo-modules-core': { ...coreBase, ...coreDsl },
    '@kit.ArkTS': {
      util: {
        Base64Helper: class {
          decodeSync(input) {
            return Buffer.from(input, 'base64');
          }
        },
      },
    },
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
  const prior = globalThis.__EXGLContexts;
  t.after(() => {
    globalThis.__EXGLContexts = prior;
  });
  const bridge = {
    gl(op, params) {
      if (op === 'create') {
        globalThis.__EXGLContexts = { 12: gl };
        return { context: {}, id: 12 };
      }
      if (op === 'destroy') return true;
      assert.equal(op, 'readFrame');
      data.frame = params;
      assert.equal(data.read, other);
      if (data.failRead) throw new Error('read failed');
      let remaining = params.width * params.height * 4;
      return () => {
        if (!remaining) return '';
        const n = Math.min(remaining, 192 * 1024);
        remaining -= n;
        return Buffer.alloc(n, 0x42).toString('base64');
      };
    },
  };
  const api = load(path.join(__dirname, '../GLBindings.harmony.ts'), {
    'expo-modules-core': { requireNativeModule: () => native },
    'react-native': { TurboModuleRegistry: { getEnforcing: () => bridge } },
  }).default;
  api.createSurface('');
  return { api, native, data, other, original, module };
}
test('snapshot spans multiple blocks, restores read binding, releases the PixelMap and frame', async (t) => {
  const { api, data, other, original, module } = setup(t);
  const res = await api.takeSnapshotAsync(12, { format: 'png', framebuffer: other, flip: true });
  assert.equal(data.read, original);
  assert.equal(data.frame.flip, true);
  assert.equal(data.format, 'png');
  assert.equal(res.uri, res.localUri);
  assert.deepEqual(data.bytes, Buffer.alloc(256 * 256 * 4, 0x42));
  assert.equal(data.released, true);
  assert.equal(module.frames.size, 0);
  assert.equal(module.allocated, 0);
});
test('failures do not leak packed pixel memory or mutate the previous framebuffer', async (t) => {
  const { api, data, other, original, module } = setup(t);
  data.failRead = true;
  await assert.rejects(api.takeSnapshotAsync(12, { framebuffer: other }), /read failed/);
  assert.equal(data.read, original);
  data.failRead = false;
  data.failSave = true;
  await assert.rejects(api.takeSnapshotAsync(12, { framebuffer: other }), /codec failed/);
  assert.equal(data.released, true);
  assert.equal(module.allocated, 0);
  assert.equal(module.frames.size, 0);
});
test('invalid geometry, malformed chunk sequence and released frames are rejected', async (t) => {
  const { api, native } = setup(t);
  await assert.rejects(
    api.takeSnapshotAsync(12, { rect: { x: -1, y: 0, width: 1, height: 1 } }),
    RangeError
  );
  await assert.rejects(api.takeSnapshotAsync(12, { compress: NaN }), RangeError);
  await assert.rejects(native.beginFrame(8192, 8192), { code: 'ERR_GL_FRAME_SIZE' });
  const id = await native.beginFrame(1, 1);
  await assert.rejects(native.appendFrame(id, 'AAAAAABC'), { code: 'ERR_GL_FRAME_DATA' });
  await assert.rejects(native.saveFrame(id, {}), { code: 'ERR_GL_FRAME_DATA' });
  await native.discardFrame(id);
  await assert.rejects(native.appendFrame(id, 'AQID'), { code: 'ERR_GL_FRAME_NOT_FOUND' });
});

test('EXGLImageUtils strips HarmonyOS bundle authority from file:// URIs', () => {
  const imageUtils = fs.readFileSync(
    path.resolve(__dirname, '../../../common/EXGLImageUtils.cpp'),
    'utf8'
  );
  assert.match(imageUtils, /#ifdef __OHOS__[\s\S]*std::strchr\(pathStart, '\/'\)/);
});
