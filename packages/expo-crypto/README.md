# @expo-rnoh/expo-crypto

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-crypto) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/crypto/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-crypto` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `@kit.CryptoArchitectureKit` 与 `@kit.ArkTS` 提供加密安全随机数、UUID、消息摘要及 AES-GCM 加解密能力，与官方 `expo-crypto` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-crypto@57.0.4`，当前伴生包版本 `57.0.4-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-crypto
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Crypto from 'expo-crypto';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生层注册了 `ExpoCrypto`（`CryptoModule`）与 `ExpoCryptoAES`（`AesCryptoModule`）两个模块；JS 差异层位于 `overlay/src/Crypto.ts` 与 `overlay/src/ExpoCrypto.harmony.ts`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `randomUUID` | `() => string` | 支持。底层调用 `@kit.ArkTS` 的 `util.generateRandomUUID(true)` 生成加密安全的 RFC 4122 v4 UUID 字符串。 |
| `getRandomBytes` | `(byteCount: number) => Uint8Array` | 支持。校验 `byteCount` 在 `0` 至 `1024`（向下取整，超出抛 `TypeError`）。在 HarmonyOS 上不会在 `__DEV__` 下回退到 `Math.random`，始终调用原生 `cryptoFramework.createRandom().generateRandomSync()`。 |
| `getRandomBytesAsync` | `(byteCount: number) => Promise<Uint8Array>` | 支持。参数范围 `0..1024`，调用原生安全随机数生成并异步返回 `Uint8Array`。 |
| `getRandomValues` | `<T extends IntBasedTypedArray \| UintBasedTypedArray>(typedArray: T) => T` | 支持。原地填充整数型 `TypedArray` 并返回原数组。`ExpoCrypto.harmony.ts` 按每批最多 `1024` 字节分块调用原生 `ExpoCrypto.getRandomValues`（底层使用 `cryptoFramework.createRandom().generateRandomSync()`，原生单次上限为 `65536` 字节），支持大于 `1024` 字节的缓冲区。 |
| `digestStringAsync` | `(algorithm: CryptoDigestAlgorithm, data: string, options?: CryptoDigestOptions) => Promise<Digest>` | 支持（部分算法受限）。使用 `util.TextEncoder().encodeInto()` 将字符串按 UTF-8 编码后，经 `cryptoFramework.createMd()` 计算摘要。`options.encoding` 默认为 `CryptoEncoding.HEX`（小写十六进制），设为 `CryptoEncoding.BASE64` 时使用 `util.Base64Helper().encodeToStringSync()` 输出标准 Base64。**仅支持 `SHA-1`、`SHA-256`、`SHA-384`、`SHA-512`、`MD5`**；传入 `MD2` 或 `MD4` 将抛出 `ERR_CRYPTO`。 |
| `digest` | `(algorithm: CryptoDigestAlgorithm, data: BufferSource) => Promise<ArrayBuffer>` | 支持（部分算法受限）。`BufferSource` 支持 `ArrayBuffer`、`DataView` 与各类 `TypedArray`，内部转为 `Uint8Array` 视图后经 `cryptoFramework.createMd()` 计算摘要并返回 `ArrayBuffer`。**仅支持 `SHA-1`、`SHA-256`、`SHA-384`、`SHA-512`、`MD5`**；传入 `MD2` 或 `MD4` 将抛出 `ERR_CRYPTO`。 |
| `aesEncryptAsync` | `(plaintext: BinaryInput, key: AESEncryptionKey, options?: AESEncryptOptions) => Promise<AESSealedData>` | 支持（标签长度受限）。基于 `cryptoFramework.createCipher('AES{128\|192\|256}\|GCM\|NoPadding')` 执行 AES-GCM 加密。`plaintext` 与 `options.additionalData` 支持 `Uint8Array`、`ArrayBuffer` 或 Base64 字符串；`options.nonce` 支持 `{ length: number }`（默认随机生成 `12` 字节 IV）或 `{ bytes: BinaryInput }` 自定义 IV。**`options.tagLength` 在 HarmonyOS 上仅支持 `16` 字节**（默认值），传入其他值将抛出 `ERR_CRYPTO_TAG`。返回打包为 `IV \|\| ciphertext \|\| tag` 的 `AESSealedData` 共享对象。 |
| `aesDecryptAsync` | `(sealedData: AESSealedData, key: AESEncryptionKey, options?: AESDecryptOptions) => Promise<Uint8Array \| string>` | 支持（标签长度受限）。基于 `cryptoFramework.createCipher('AES{128\|192\|256}\|GCM\|NoPadding')` 执行 AES-GCM 认证解密。支持 `options.additionalData`（AAD）；`options.output` 默认为 `'bytes'` 返回 `Uint8Array`，设为 `'base64'` 时返回 Base64 字符串。**仅支持 `sealedData.tagSize === 16`**，否则抛出 `ERR_CRYPTO_TAG`。 |

### Classes

#### `AESEncryptionKey`

原生共享对象（`ExpoEncryptionKey`），底层持有 `@kit.CryptoArchitectureKit` 的 `cryptoFramework.SymKey`。在对象释放（`deallocate()`）时自动调用 `key.clearMem()` 清理密钥内存，并向运行时上报密钥字节数的附加内存压力。

| 成员 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `AESEncryptionKey.generate` | `(size?: AESKeySize) => Promise<AESEncryptionKey>` | 支持。通过 `cryptoFramework.createSymKeyGenerator('AES' + size).generateSymKey()` 生成对称密钥，默认 `256` 位，支持 `128`、`192`、`256`；非法位宽抛 `ERR_CRYPTO_KEY`。 |
| `AESEncryptionKey.import` | `(bytes: Uint8Array) => Promise<AESEncryptionKey>`<br>`(keyString: string, encoding: 'hex' \| 'base64') => Promise<AESEncryptionKey>` | 支持。从 `Uint8Array`、`ArrayBuffer` 或 `'hex'` / `'base64'` 编码字符串导入密钥（传入字符串且未指定 `encoding` 时原生默认 `'hex'`），经 `convertKey()` 构造 `SymKey`。解码后长度须为 `16`/`24`/`32` 字节（128/192/256 位）。 |
| `size` | `readonly size: AESKeySize` | 支持。返回密钥位宽（`128`、`192` 或 `256`）。 |
| `bytes` | `() => Promise<Uint8Array>` | 支持。通过 `key.getEncoded().data` 导出密钥原始字节的独立拷贝。 |
| `encoded` | `(encoding: 'hex' \| 'base64') => Promise<string>` | 支持。导出为小写十六进制字符串或标准 Base64 字符串；传入其他编码抛 `ERR_CRYPTO_ENCODING`。 |

#### `AESSealedData`

原生共享对象（`ExpoSealedData`），内部以连续字节数组 `IV || ciphertext || tag` 保存 AES-GCM 加密数据。

| 成员 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `AESSealedData.fromCombined` | `(combined: BinaryInput, config?: AESSealedDataConfig) => AESSealedData` | 支持。从组合数据解析 `AESSealedData`，默认 `ivLength = 12`、`tagLength = 16`。校验 `ivLength >= 0`、`tagLength` 为合法 `GCMTagByteLength`（`16`/`15`/`14`/`13`/`12`/`8`/`4`）且数据长度不小于 `ivLength + tagLength`，否则抛 `ERR_INVALID_SEALED_DATA_CONFIG`。 |
| `AESSealedData.fromParts` | `(iv: BinaryInput, ciphertext: BinaryInput, tag: BinaryInput) => AESSealedData`<br>`(iv: BinaryInput, ciphertextWithTag: BinaryInput, tagLength?: number) => AESSealedData` | 支持。从独立的 `iv`、`ciphertext`、`tag` 或带尾部认证标签的 `ciphertextWithTag`（`tagLength` 默认 `16`）构造 `AESSealedData`。注：构造时允许所有标准 `GCMTagByteLength`，但交给 `aesDecryptAsync` 解密时仅支持 `16` 字节标签。 |
| `combinedSize` | `readonly combinedSize: number` | 支持。返回组合数据（IV + 密文 + 标签）的总字节长度。 |
| `ivSize` | `readonly ivSize: number` | 支持。返回初始化向量（IV / nonce）的字节长度。 |
| `tagSize` | `readonly tagSize: GCMTagByteLength` | 支持。返回认证标签的字节长度。 |
| `iv` | `(encoding?: 'bytes' \| 'base64') => Promise<Uint8Array \| string>` | 支持。读取初始化向量，默认 `'bytes'` 返回 `Uint8Array`，设为 `'base64'` 返回 Base64 字符串。 |
| `tag` | `(encoding?: 'bytes' \| 'base64') => Promise<Uint8Array \| string>` | 支持。读取尾部认证标签，默认 `'bytes'` 返回 `Uint8Array`，设为 `'base64'` 返回 Base64 字符串。 |
| `combined` | `(encoding?: 'bytes' \| 'base64') => Promise<Uint8Array \| string>` | 支持。读取 `IV \|\| ciphertext \|\| tag` 完整拼接数据，默认 `'bytes'` 返回 `Uint8Array`，设为 `'base64'` 返回 Base64 字符串。 |
| `ciphertext` | `(options?: { includeTag?: boolean; encoding?: 'bytes' \| 'base64' }) => Promise<Uint8Array \| string>` | 支持。读取密文内容；`includeTag` 默认 `false`（不包含尾部标签），`encoding` 默认 `'bytes'`。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `CryptoDigestAlgorithm` | `SHA1 = "SHA-1"`, `SHA256 = "SHA-256"`, `SHA384 = "SHA-384"`, `SHA512 = "SHA-512"`, `MD5 = "MD5"`, `MD2 = "MD2"`, `MD4 = "MD4"` | HarmonyOS 支持 `SHA1`、`SHA256`、`SHA384`、`SHA512`、`MD5`；**不支持 `MD2` 与 `MD4`**（调用摘要方法时将抛出 `ERR_CRYPTO`）。 |
| `CryptoEncoding` | `HEX = "hex"`, `BASE64 = "base64"` | 全部支持。 |
| `AESKeySize` | `AES128 = 128`, `AES192 = 192`, `AES256 = 256` | 全部支持（包括 192 位密钥）。 |
| `CryptoDigestOptions` | `{ encoding: CryptoEncoding }` | 摘要输出编码选项。 |
| `Digest` | `string` | 摘要字符串类型别名。 |
| `BinaryInput` | `string \| Uint8Array \| ArrayBuffer` | AES 接口的二进制输入类型；传入 `string` 时须为合法 Base64 编码。 |
| `GCMTagByteLength` | `16 \| 15 \| 14 \| 13 \| 12 \| 8 \| 4` | `AESSealedData` 解析支持全部取值；`aesEncryptAsync` / `aesDecryptAsync` 在 HarmonyOS 上仅支持 `16`。 |
| `GCMNonceParam` | `{ length: number } \| { bytes: BinaryInput }` | 加密 IV 配置，指定随机生成字节长度或直接提供 IV 字节。 |
| `AESSealedDataConfig` | `{ ivLength: number; tagLength: GCMTagByteLength }` | `AESSealedData.fromCombined` 解析配置。 |
| `AESEncryptOptions` | `{ nonce?: GCMNonceParam; tagLength?: GCMTagByteLength; additionalData?: BinaryInput }` | `aesEncryptAsync` 可选参数；`tagLength` 仅支持 `16`。 |
| `AESDecryptOptions` | `{ output?: 'bytes' \| 'base64'; additionalData?: BinaryInput }` | `aesDecryptAsync` 可选参数（另有重载类型 `Base64DecryptOptions`、`ArrayBufferDecryptOptions`）。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_CRYPTO` | 摘要算法不受支持（如 `MD2`、`MD4` 或未知算法）、原生 `getRandomValues` 字节长度不在 `0..65536` 整数范围内，或 `digestStringAsync` 参数校验失败。 |
| `ERR_CRYPTO_KEY` | AES 密钥位宽非 `128`/`192`/`256`、十六进制密钥格式非法，或未传入有效的 `AESEncryptionKey` 共享对象。 |
| `ERR_CRYPTO_ENCODING` | 导入或导出密钥时传入了 `'hex'` 与 `'base64'` 之外的编码名称。 |
| `ERR_CRYPTO_INPUT` | AES 接口收到 `null`/`undefined` 或非 `Uint8Array`/`ArrayBuffer`/Base64 字符串的输入。 |
| `ERR_CRYPTO_NONCE` | `aesEncryptAsync` 指定的随机 nonce 长度不是正整数。 |
| `ERR_CRYPTO_TAG` | `aesEncryptAsync` 或 `aesDecryptAsync` 使用了非 `16` 字节的 GCM 认证标签。 |
| `ERR_CRYPTO_SEALED_DATA` | `aesDecryptAsync` 未传入有效的 `AESSealedData` 共享对象。 |
| `ERR_CRYPTO_ENCRYPT` | AES-GCM 加密后的原生输出长度异常。 |
| `ERR_INVALID_SEALED_DATA_CONFIG` | `AESSealedData.fromCombined` / `fromParts` 参数不合法（`ivLength < 0`、`tagLength` 非合法 GCM 长度，或输入数据长度不足以容纳 IV 与标签）。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
