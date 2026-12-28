#pragma once

#include <js_native_api.h>
#include <js_native_api_types.h>
#include <jsi/jsi.h>
#include <cstdint>
#include <functional>
#include <memory>
#include <stdexcept>
#include <string>
#include <utility>
#include <variant>
#include <vector>

namespace expo_harmony {

enum class ExpoTypedArrayKind : uint8_t {
  ArrayBuffer = 0,
  Int8Array = 1,
  Int16Array = 2,
  Int32Array = 3,
  Uint8Array = 4,
  Uint8ClampedArray = 5,
  Uint16Array = 6,
  Uint32Array = 7,
  Float32Array = 8,
  Float64Array = 9,
  BigInt64Array = 10,
  BigUint64Array = 11,
};

struct ExpoBinary {
  ExpoTypedArrayKind kind = ExpoTypedArrayKind::ArrayBuffer;
  std::shared_ptr<std::vector<uint8_t>> bytes;
};

struct ExpoSharedObjectRef {
  long objectId = 0;
  std::string moduleName;
  std::string className;
  std::string nativeRefType;
  int32_t memoryPressure = 0;
};

class ExpoNativeException final : public std::runtime_error {
 public:
  std::string code;

  ExpoNativeException(std::string errorCode, std::string message)
      : std::runtime_error(std::move(message)), code(std::move(errorCode)) {}
};

struct ExpoNapiBridgeHooks {
  std::function<napi_value(napi_env, long)> resolveSharedObject;
  std::function<ExpoSharedObjectRef(napi_env, napi_value)> registerSharedObject;
};

struct ExpoJSIBridgeHooks {
  std::function<facebook::jsi::Value(facebook::jsi::Runtime&, const ExpoSharedObjectRef&)>
      wrapSharedObject;
};

struct ExpoValue {
  using Array = std::vector<ExpoValue>;
  using Object = std::vector<std::pair<std::string, ExpoValue>>;
  using Storage = std::variant<
      std::monostate,
      std::nullptr_t,
      bool,
      double,
      std::string,
      ExpoBinary,
      ExpoSharedObjectRef,
      Array,
      Object>;

  Storage data;

  static ExpoValue undefined();
  static ExpoValue null();
  static ExpoValue boolean(bool value);
  static ExpoValue number(double value);
  static ExpoValue string(std::string value);

  bool isUndefined() const;
  bool isObject() const;
  bool isArray() const;
  bool isString() const;
  bool isSharedObjectRef() const;
  const ExpoValue* findField(const std::string& key) const;
};

struct ExpoNativeError {
  std::string code;
  std::string message;
};

class NapiHandleScope final {
 public:
  explicit NapiHandleScope(napi_env env);
  ~NapiHandleScope();

  NapiHandleScope(const NapiHandleScope&) = delete;
  NapiHandleScope& operator=(const NapiHandleScope&) = delete;

 private:
  napi_env m_env = nullptr;
  napi_handle_scope m_scope = nullptr;
};

ExpoValue jsiToExpoValue(
    facebook::jsi::Runtime& rt,
    const facebook::jsi::Value& val,
    int depth = 0);

napi_value expoValueToNapi(
    napi_env env,
    const ExpoValue& val,
    const ExpoNapiBridgeHooks* hooks = nullptr);

ExpoValue napiToExpoValue(
    napi_env env,
    napi_value val,
    int depth = 0,
    const ExpoNapiBridgeHooks* hooks = nullptr);

facebook::jsi::Value expoValueToJSI(
    facebook::jsi::Runtime& rt,
    const ExpoValue& val,
    const ExpoJSIBridgeHooks* hooks = nullptr);

void clearPendingNapiException(napi_env env);

ExpoNativeError extractNapiError(napi_env env, napi_value errVal);

facebook::jsi::Value makeJSIError(
    facebook::jsi::Runtime& rt,
    const std::string& code,
    const std::string& message);

} // namespace expo_harmony
