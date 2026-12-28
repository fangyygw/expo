#include "ExpoJSIValue.h"
#include "MemoryBuffer.h"
#include "SharedObject.h"
#include "TypedArray.h"
#include <cmath>
#include <cstring>
#include <stdexcept>

namespace expo_harmony {
namespace {

constexpr int kMaxConversionDepth = 64;

size_t napiTypedArrayElementSize(napi_typedarray_type type) {
  switch (type) {
    case napi_int8_array:
    case napi_uint8_array:
    case napi_uint8_clamped_array:
      return 1;
    case napi_int16_array:
    case napi_uint16_array:
      return 2;
    case napi_int32_array:
    case napi_uint32_array:
    case napi_float32_array:
      return 4;
    case napi_float64_array:
    case napi_bigint64_array:
    case napi_biguint64_array:
      return 8;
    default:
      return 1;
  }
}

ExpoTypedArrayKind fromNapiTypedArrayType(napi_typedarray_type type) {
  switch (type) {
    case napi_int8_array:
      return ExpoTypedArrayKind::Int8Array;
    case napi_uint8_array:
      return ExpoTypedArrayKind::Uint8Array;
    case napi_uint8_clamped_array:
      return ExpoTypedArrayKind::Uint8ClampedArray;
    case napi_int16_array:
      return ExpoTypedArrayKind::Int16Array;
    case napi_uint16_array:
      return ExpoTypedArrayKind::Uint16Array;
    case napi_int32_array:
      return ExpoTypedArrayKind::Int32Array;
    case napi_uint32_array:
      return ExpoTypedArrayKind::Uint32Array;
    case napi_float32_array:
      return ExpoTypedArrayKind::Float32Array;
    case napi_float64_array:
      return ExpoTypedArrayKind::Float64Array;
    case napi_bigint64_array:
      return ExpoTypedArrayKind::BigInt64Array;
    case napi_biguint64_array:
      return ExpoTypedArrayKind::BigUint64Array;
    default:
      return ExpoTypedArrayKind::Uint8Array;
  }
}

napi_typedarray_type toNapiTypedArrayType(ExpoTypedArrayKind kind) {
  switch (kind) {
    case ExpoTypedArrayKind::Int8Array:
      return napi_int8_array;
    case ExpoTypedArrayKind::Int16Array:
      return napi_int16_array;
    case ExpoTypedArrayKind::Int32Array:
      return napi_int32_array;
    case ExpoTypedArrayKind::Uint8Array:
      return napi_uint8_array;
    case ExpoTypedArrayKind::Uint8ClampedArray:
      return napi_uint8_clamped_array;
    case ExpoTypedArrayKind::Uint16Array:
      return napi_uint16_array;
    case ExpoTypedArrayKind::Uint32Array:
      return napi_uint32_array;
    case ExpoTypedArrayKind::Float32Array:
      return napi_float32_array;
    case ExpoTypedArrayKind::Float64Array:
      return napi_float64_array;
    case ExpoTypedArrayKind::BigInt64Array:
      return napi_bigint64_array;
    case ExpoTypedArrayKind::BigUint64Array:
      return napi_biguint64_array;
    case ExpoTypedArrayKind::ArrayBuffer:
    default:
      return napi_uint8_array;
  }
}

const char* typedArrayCtorName(ExpoTypedArrayKind kind) {
  switch (kind) {
    case ExpoTypedArrayKind::Int8Array:
      return "Int8Array";
    case ExpoTypedArrayKind::Int16Array:
      return "Int16Array";
    case ExpoTypedArrayKind::Int32Array:
      return "Int32Array";
    case ExpoTypedArrayKind::Uint8Array:
      return "Uint8Array";
    case ExpoTypedArrayKind::Uint8ClampedArray:
      return "Uint8ClampedArray";
    case ExpoTypedArrayKind::Uint16Array:
      return "Uint16Array";
    case ExpoTypedArrayKind::Uint32Array:
      return "Uint32Array";
    case ExpoTypedArrayKind::Float32Array:
      return "Float32Array";
    case ExpoTypedArrayKind::Float64Array:
      return "Float64Array";
    case ExpoTypedArrayKind::BigInt64Array:
      return "BigInt64Array";
    case ExpoTypedArrayKind::BigUint64Array:
      return "BigUint64Array";
    case ExpoTypedArrayKind::ArrayBuffer:
    default:
      return "Uint8Array";
  }
}

std::string readNapiString(napi_env env, napi_value value) {
  size_t length = 0;
  if (napi_get_value_string_utf8(env, value, nullptr, 0, &length) != napi_ok) {
    clearPendingNapiException(env);
    return "";
  }
  std::string result(length, '\0');
  if (length > 0) {
    napi_get_value_string_utf8(env, value, result.data(), length + 1, &length);
  }
  return result;
}

bool isDataViewObject(facebook::jsi::Runtime& rt, const facebook::jsi::Object& obj) {
  auto dvVal = rt.global().getProperty(rt, "DataView");
  if (!dvVal.isObject()) {
    return false;
  }
  auto dvObj = dvVal.asObject(rt);
  if (!dvObj.isFunction(rt)) {
    return false;
  }
  return obj.instanceOf(rt, dvObj.asFunction(rt));
}

ExpoBinary copyBinarySlice(
    ExpoTypedArrayKind kind,
    const uint8_t* ptr,
    size_t byteLength) {
  auto vec = std::make_shared<std::vector<uint8_t>>(byteLength);
  if (byteLength > 0 && ptr != nullptr) {
    std::memcpy(vec->data(), ptr, byteLength);
  }
  return ExpoBinary{kind, std::move(vec)};
}

std::string formatDouble(double value) {
  if (std::isfinite(value) && std::floor(value) == value &&
      std::fabs(value) < 9007199254740992.0) {
    return std::to_string(static_cast<long long>(value));
  }
  return std::to_string(value);
}

} // namespace

ExpoValue ExpoValue::undefined() {
  return ExpoValue{std::monostate{}};
}

ExpoValue ExpoValue::null() {
  return ExpoValue{nullptr};
}

ExpoValue ExpoValue::boolean(bool value) {
  return ExpoValue{value};
}

ExpoValue ExpoValue::number(double value) {
  return ExpoValue{value};
}

ExpoValue ExpoValue::string(std::string value) {
  return ExpoValue{std::move(value)};
}

bool ExpoValue::isUndefined() const {
  return std::holds_alternative<std::monostate>(data);
}

bool ExpoValue::isObject() const {
  return std::holds_alternative<Object>(data);
}

bool ExpoValue::isArray() const {
  return std::holds_alternative<Array>(data);
}

bool ExpoValue::isString() const {
  return std::holds_alternative<std::string>(data);
}

bool ExpoValue::isSharedObjectRef() const {
  return std::holds_alternative<ExpoSharedObjectRef>(data);
}

const ExpoValue* ExpoValue::findField(const std::string& key) const {
  if (!std::holds_alternative<Object>(data)) {
    return nullptr;
  }
  const auto& fields = std::get<Object>(data);
  for (const auto& entry : fields) {
    if (entry.first == key) {
      return &entry.second;
    }
  }
  return nullptr;
}

NapiHandleScope::NapiHandleScope(napi_env env) : m_env(env) {
  if (env != nullptr) {
    if (napi_open_handle_scope(env, &m_scope) != napi_ok) {
      m_scope = nullptr;
    }
  }
}

NapiHandleScope::~NapiHandleScope() {
  if (m_env != nullptr && m_scope != nullptr) {
    napi_close_handle_scope(m_env, m_scope);
  }
}

void clearPendingNapiException(napi_env env) {
  bool pending = false;
  if (napi_is_exception_pending(env, &pending) == napi_ok && pending) {
    napi_value ignored = nullptr;
    napi_get_and_clear_last_exception(env, &ignored);
  }
}

ExpoValue jsiToExpoValue(
    facebook::jsi::Runtime& rt,
    const facebook::jsi::Value& val,
    int depth) {
  if (depth > kMaxConversionDepth) {
    throw facebook::jsi::JSError(rt, "Maximum value conversion depth exceeded");
  }
  if (val.isUndefined() || val.isSymbol()) {
    return ExpoValue::undefined();
  }
  if (val.isNull()) {
    return ExpoValue::null();
  }
  if (val.isBool()) {
    return ExpoValue::boolean(val.getBool());
  }
  if (val.isNumber()) {
    return ExpoValue::number(val.getNumber());
  }
  if (val.isString()) {
    return ExpoValue::string(val.getString(rt).utf8(rt));
  }
  if (val.isBigInt()) {
    auto stringFn = rt.global().getPropertyAsFunction(rt, "String");
    auto strVal = stringFn.call(rt, val);
    return ExpoValue::string(strVal.asString(rt).utf8(rt));
  }
  if (!val.isObject()) {
    return ExpoValue::undefined();
  }

  auto obj = val.getObject(rt);
  if (obj.isFunction(rt)) {
    return ExpoValue::undefined();
  }
  if (obj.hasNativeState<expo::SharedObject::NativeState>(rt)) {
    auto ns = obj.getNativeState<expo::SharedObject::NativeState>(rt);
    if (ns && ns->objectId > 0) {
      return ExpoValue{ExpoSharedObjectRef{ns->objectId, "", "", "", 0}};
    }
  } else if (obj.hasProperty(rt, "__expo_shared_object_id__")) {
    auto idVal = obj.getProperty(rt, "__expo_shared_object_id__");
    if (idVal.isNumber()) {
      double d = idVal.getNumber();
      if (std::isfinite(d) && d > 0.0 && std::floor(d) == d && d <= 9007199254740991.0) {
        return ExpoValue{ExpoSharedObjectRef{static_cast<long>(d), "", "", "", 0}};
      }
    }
  }
  if (obj.isArrayBuffer(rt)) {
    auto ab = obj.getArrayBuffer(rt);
    if (ab.detached(rt)) {
      throw facebook::jsi::JSError(rt, "Cannot pass a detached ArrayBuffer");
    }
    return ExpoValue{copyBinarySlice(
        ExpoTypedArrayKind::ArrayBuffer, ab.data(rt), ab.size(rt))};
  }
  if (expo::isTypedArray(rt, obj)) {
    if (isDataViewObject(rt, obj)) {
      auto bufferVal = obj.getProperty(rt, "buffer");
      if (!bufferVal.isObject() || !bufferVal.getObject(rt).isArrayBuffer(rt)) {
        throw facebook::jsi::JSError(rt, "DataView has no ArrayBuffer");
      }
      auto ab = bufferVal.getObject(rt).getArrayBuffer(rt);
      if (ab.detached(rt)) {
        throw facebook::jsi::JSError(rt, "Cannot pass a detached DataView");
      }
      size_t offset = static_cast<size_t>(obj.getProperty(rt, "byteOffset").asNumber());
      size_t length = static_cast<size_t>(obj.getProperty(rt, "byteLength").asNumber());
      if (offset > ab.size(rt) || length > ab.size(rt) - offset) {
        throw facebook::jsi::JSError(rt, "DataView bounds out of range");
      }
      return ExpoValue{copyBinarySlice(
          ExpoTypedArrayKind::ArrayBuffer, ab.data(rt) + offset, length)};
    }
    expo::TypedArray ta(rt, obj);
    auto ab = ta.getBuffer(rt);
    if (ab.detached(rt)) {
      throw facebook::jsi::JSError(rt, "Cannot pass a detached TypedArray");
    }
    size_t offset = ta.byteOffset(rt);
    size_t length = ta.byteLength(rt);
    if (offset > ab.size(rt) || length > ab.size(rt) - offset) {
      throw facebook::jsi::JSError(rt, "TypedArray bounds out of range");
    }
    auto kind = static_cast<ExpoTypedArrayKind>(ta.getKind(rt));
    auto* ptr = static_cast<const uint8_t*>(ta.getRawPointer(rt));
    return ExpoValue{copyBinarySlice(kind, ptr, length)};
  }
  if (obj.isArray(rt)) {
    auto arr = obj.getArray(rt);
    size_t len = arr.size(rt);
    ExpoValue::Array result;
    result.reserve(len);
    for (size_t i = 0; i < len; i++) {
      result.push_back(jsiToExpoValue(rt, arr.getValueAtIndex(rt, i), depth + 1));
    }
    return ExpoValue{std::move(result)};
  }

  if (obj.hasProperty(rt, "toJSON")) {
    auto toJsonVal = obj.getProperty(rt, "toJSON");
    if (toJsonVal.isObject() && toJsonVal.getObject(rt).isFunction(rt)) {
      auto serialized = toJsonVal.getObject(rt).getFunction(rt).callWithThis(rt, obj);
      return jsiToExpoValue(rt, serialized, depth + 1);
    }
  }

  auto names = obj.getPropertyNames(rt);
  size_t count = names.size(rt);
  ExpoValue::Object result;
  result.reserve(count);
  for (size_t i = 0; i < count; i++) {
    auto keyStr = names.getValueAtIndex(rt, i).getString(rt);
    auto propVal = obj.getProperty(rt, keyStr);
    if (propVal.isUndefined() || propVal.isSymbol()) {
      continue;
    }
    if (propVal.isObject() && propVal.getObject(rt).isFunction(rt)) {
      continue;
    }
    result.emplace_back(keyStr.utf8(rt), jsiToExpoValue(rt, propVal, depth + 1));
  }
  return ExpoValue{std::move(result)};
}

napi_value expoValueToNapi(
    napi_env env,
    const ExpoValue& val,
    const ExpoNapiBridgeHooks* hooks) {
  napi_value out = nullptr;
  if (std::holds_alternative<std::monostate>(val.data)) {
    napi_get_undefined(env, &out);
    return out;
  }
  if (std::holds_alternative<std::nullptr_t>(val.data)) {
    napi_get_null(env, &out);
    return out;
  }
  if (std::holds_alternative<bool>(val.data)) {
    napi_get_boolean(env, std::get<bool>(val.data), &out);
    return out;
  }
  if (std::holds_alternative<double>(val.data)) {
    napi_create_double(env, std::get<double>(val.data), &out);
    return out;
  }
  if (std::holds_alternative<std::string>(val.data)) {
    const auto& str = std::get<std::string>(val.data);
    napi_create_string_utf8(env, str.data(), str.size(), &out);
    return out;
  }
  if (std::holds_alternative<ExpoSharedObjectRef>(val.data)) {
    const auto& ref = std::get<ExpoSharedObjectRef>(val.data);
    if (hooks == nullptr || !hooks->resolveSharedObject) {
      throw ExpoNativeException("ERR_SHARED_OBJECT_RELEASED", "SharedObject resolver missing");
    }
    return hooks->resolveSharedObject(env, ref.objectId);
  }
  if (std::holds_alternative<ExpoBinary>(val.data)) {
    const auto& bin = std::get<ExpoBinary>(val.data);
    size_t byteLen = bin.bytes ? bin.bytes->size() : 0;
    void* dst = nullptr;
    napi_value ab = nullptr;
    napi_status status = napi_create_arraybuffer(env, byteLen, &dst, &ab);
    if (status != napi_ok || ab == nullptr) {
      clearPendingNapiException(env);
      throw std::runtime_error("Failed to create NAPI ArrayBuffer");
    }
    if (byteLen > 0 && dst != nullptr) {
      std::memcpy(dst, bin.bytes->data(), byteLen);
    }
    if (bin.kind == ExpoTypedArrayKind::ArrayBuffer) {
      return ab;
    }
    napi_typedarray_type taType = toNapiTypedArrayType(bin.kind);
    size_t elemSize = napiTypedArrayElementSize(taType);
    size_t elemCount = byteLen / elemSize;
    status = napi_create_typedarray(env, taType, elemCount, ab, 0, &out);
    if (status != napi_ok || out == nullptr) {
      clearPendingNapiException(env);
      throw std::runtime_error("Failed to create NAPI TypedArray");
    }
    return out;
  }
  if (std::holds_alternative<ExpoValue::Array>(val.data)) {
    const auto& arr = std::get<ExpoValue::Array>(val.data);
    napi_create_array_with_length(env, arr.size(), &out);
    for (size_t i = 0; i < arr.size(); i++) {
      napi_set_element(env, out, static_cast<uint32_t>(i), expoValueToNapi(env, arr[i], hooks));
    }
    return out;
  }

  const auto& fields = std::get<ExpoValue::Object>(val.data);
  napi_create_object(env, &out);
  for (const auto& entry : fields) {
    napi_set_named_property(
        env, out, entry.first.c_str(), expoValueToNapi(env, entry.second, hooks));
  }
  return out;
}

ExpoValue napiToExpoValue(
    napi_env env,
    napi_value val,
    int depth,
    const ExpoNapiBridgeHooks* hooks) {
  if (val == nullptr) {
    return ExpoValue::undefined();
  }
  if (depth > kMaxConversionDepth) {
    throw std::runtime_error("Maximum native value conversion depth exceeded");
  }
  napi_valuetype type = napi_undefined;
  if (napi_typeof(env, val, &type) != napi_ok) {
    clearPendingNapiException(env);
    return ExpoValue::undefined();
  }
  switch (type) {
    case napi_undefined:
    case napi_symbol:
    case napi_function:
    case napi_external:
      return ExpoValue::undefined();
    case napi_null:
      return ExpoValue::null();
    case napi_boolean: {
      bool b = false;
      napi_get_value_bool(env, val, &b);
      return ExpoValue::boolean(b);
    }
    case napi_number: {
      double d = 0.0;
      napi_get_value_double(env, val, &d);
      return ExpoValue::number(d);
    }
    case napi_string:
      return ExpoValue::string(readNapiString(env, val));
    case napi_bigint: {
      napi_value coerced = nullptr;
      if (napi_coerce_to_string(env, val, &coerced) == napi_ok && coerced != nullptr) {
        return ExpoValue::string(readNapiString(env, coerced));
      }
      clearPendingNapiException(env);
      return ExpoValue::undefined();
    }
    case napi_object:
      break;
    default:
      return ExpoValue::undefined();
  }

  bool isTypedArray = false;
  if (napi_is_typedarray(env, val, &isTypedArray) == napi_ok && isTypedArray) {
    napi_typedarray_type taType = napi_uint8_array;
    size_t length = 0;
    void* data = nullptr;
    napi_value ab = nullptr;
    size_t byteOffset = 0;
    if (napi_get_typedarray_info(
            env, val, &taType, &length, &data, &ab, &byteOffset) == napi_ok) {
      size_t byteLen = length * napiTypedArrayElementSize(taType);
      return ExpoValue{copyBinarySlice(
          fromNapiTypedArrayType(taType),
          static_cast<const uint8_t*>(data),
          byteLen)};
    }
    clearPendingNapiException(env);
  }

  bool isArrayBuffer = false;
  if (napi_is_arraybuffer(env, val, &isArrayBuffer) == napi_ok && isArrayBuffer) {
    void* data = nullptr;
    size_t byteLen = 0;
    if (napi_get_arraybuffer_info(env, val, &data, &byteLen) == napi_ok) {
      return ExpoValue{copyBinarySlice(
          ExpoTypedArrayKind::ArrayBuffer,
          static_cast<const uint8_t*>(data),
          byteLen)};
    }
    clearPendingNapiException(env);
  }

  bool isArray = false;
  if (napi_is_array(env, val, &isArray) == napi_ok && isArray) {
    uint32_t length = 0;
    if (napi_get_array_length(env, val, &length) != napi_ok) {
      clearPendingNapiException(env);
      return ExpoValue{ExpoValue::Array{}};
    }
    ExpoValue::Array result;
    result.reserve(length);
    for (uint32_t i = 0; i < length; i++) {
      napi_value elem = nullptr;
      if (napi_get_element(env, val, i, &elem) != napi_ok) {
        clearPendingNapiException(env);
        result.push_back(ExpoValue::undefined());
        continue;
      }
      result.push_back(napiToExpoValue(env, elem, depth + 1, hooks));
    }
    return ExpoValue{std::move(result)};
  }

  bool hasSoMarker = false;
  if (napi_has_named_property(env, val, "__expo_native_shared_object__", &hasSoMarker) == napi_ok &&
      hasSoMarker) {
    napi_value markerVal = nullptr;
    if (napi_get_named_property(env, val, "__expo_native_shared_object__", &markerVal) == napi_ok &&
        markerVal != nullptr) {
      bool isNativeSo = false;
      if (napi_get_value_bool(env, markerVal, &isNativeSo) == napi_ok && isNativeSo) {
        if (hooks != nullptr && hooks->registerSharedObject) {
          return ExpoValue{hooks->registerSharedObject(env, val)};
        }
        return ExpoValue::undefined();
      }
    }
    clearPendingNapiException(env);
  } else {
    clearPendingNapiException(env);
  }

  napi_value toJsonProp = nullptr;
  bool hasToJson = false;
  if (napi_has_named_property(env, val, "toJSON", &hasToJson) == napi_ok && hasToJson) {
    if (napi_get_named_property(env, val, "toJSON", &toJsonProp) == napi_ok &&
        toJsonProp != nullptr) {
      napi_valuetype fnType = napi_undefined;
      if (napi_typeof(env, toJsonProp, &fnType) == napi_ok && fnType == napi_function) {
        napi_value serialized = nullptr;
        if (napi_call_function(env, val, toJsonProp, 0, nullptr, &serialized) == napi_ok &&
            serialized != nullptr) {
          return napiToExpoValue(env, serialized, depth + 1, hooks);
        }
        clearPendingNapiException(env);
      }
    } else {
      clearPendingNapiException(env);
    }
  } else {
    clearPendingNapiException(env);
  }

  napi_value propNames = nullptr;
  if (napi_get_property_names(env, val, &propNames) != napi_ok || propNames == nullptr) {
    clearPendingNapiException(env);
    return ExpoValue{ExpoValue::Object{}};
  }
  uint32_t length = 0;
  if (napi_get_array_length(env, propNames, &length) != napi_ok) {
    clearPendingNapiException(env);
    return ExpoValue{ExpoValue::Object{}};
  }

  ExpoValue::Object result;
  result.reserve(length);
  for (uint32_t i = 0; i < length; i++) {
    napi_value keyVal = nullptr;
    if (napi_get_element(env, propNames, i, &keyVal) != napi_ok || keyVal == nullptr) {
      clearPendingNapiException(env);
      continue;
    }
    napi_valuetype keyType = napi_undefined;
    if (napi_typeof(env, keyVal, &keyType) != napi_ok || keyType != napi_string) {
      clearPendingNapiException(env);
      continue;
    }
    napi_value propVal = nullptr;
    if (napi_get_property(env, val, keyVal, &propVal) != napi_ok || propVal == nullptr) {
      clearPendingNapiException(env);
      continue;
    }
    napi_valuetype propType = napi_undefined;
    if (napi_typeof(env, propVal, &propType) != napi_ok ||
        propType == napi_undefined || propType == napi_function || propType == napi_symbol) {
      clearPendingNapiException(env);
      continue;
    }
    result.emplace_back(
        readNapiString(env, keyVal), napiToExpoValue(env, propVal, depth + 1, hooks));
  }
  return ExpoValue{std::move(result)};
}

facebook::jsi::Value expoValueToJSI(
    facebook::jsi::Runtime& rt,
    const ExpoValue& val,
    const ExpoJSIBridgeHooks* hooks) {
  if (std::holds_alternative<std::monostate>(val.data)) {
    return facebook::jsi::Value::undefined();
  }
  if (std::holds_alternative<std::nullptr_t>(val.data)) {
    return facebook::jsi::Value::null();
  }
  if (std::holds_alternative<bool>(val.data)) {
    return facebook::jsi::Value(std::get<bool>(val.data));
  }
  if (std::holds_alternative<double>(val.data)) {
    return facebook::jsi::Value(std::get<double>(val.data));
  }
  if (std::holds_alternative<std::string>(val.data)) {
    return facebook::jsi::String::createFromUtf8(rt, std::get<std::string>(val.data));
  }
  if (std::holds_alternative<ExpoSharedObjectRef>(val.data)) {
    const auto& ref = std::get<ExpoSharedObjectRef>(val.data);
    if (hooks != nullptr && hooks->wrapSharedObject) {
      return hooks->wrapSharedObject(rt, ref);
    }
    return facebook::jsi::Value::undefined();
  }
  if (std::holds_alternative<ExpoBinary>(val.data)) {
    const auto& bin = std::get<ExpoBinary>(val.data);
    size_t byteLen = bin.bytes ? bin.bytes->size() : 0;
    facebook::jsi::ArrayBuffer ab = byteLen == 0
        ? rt.global()
              .getPropertyAsFunction(rt, "ArrayBuffer")
              .callAsConstructor(rt, 0)
              .asObject(rt)
              .getArrayBuffer(rt)
        : facebook::jsi::ArrayBuffer(
              rt,
              std::make_shared<expo::MemoryBuffer>(
                  bin.bytes->data(),
                  byteLen,
                  [keep = bin.bytes]() {}));
    if (bin.kind == ExpoTypedArrayKind::ArrayBuffer) {
      return facebook::jsi::Value(rt, std::move(ab));
    }
    auto ctor = rt.global().getPropertyAsFunction(rt, typedArrayCtorName(bin.kind));
    return ctor.callAsConstructor(rt, std::move(ab));
  }
  if (std::holds_alternative<ExpoValue::Array>(val.data)) {
    const auto& arr = std::get<ExpoValue::Array>(val.data);
    facebook::jsi::Array jsArr(rt, arr.size());
    for (size_t i = 0; i < arr.size(); i++) {
      jsArr.setValueAtIndex(rt, i, expoValueToJSI(rt, arr[i], hooks));
    }
    return facebook::jsi::Value(rt, std::move(jsArr));
  }

  const auto& fields = std::get<ExpoValue::Object>(val.data);
  facebook::jsi::Object jsObj(rt);
  for (const auto& entry : fields) {
    jsObj.setProperty(rt, entry.first.c_str(), expoValueToJSI(rt, entry.second, hooks));
  }
  return facebook::jsi::Value(rt, std::move(jsObj));
}

ExpoNativeError extractNapiError(napi_env env, napi_value errVal) {
  ExpoNativeError result{"ERR_HARMONY_MODULE", ""};
  if (errVal == nullptr) {
    result.message = "Native module error";
    return result;
  }

  napi_valuetype valType = napi_undefined;
  if (napi_typeof(env, errVal, &valType) == napi_ok && valType == napi_object) {
    napi_value codeVal = nullptr;
    if (napi_get_named_property(env, errVal, "code", &codeVal) == napi_ok &&
        codeVal != nullptr) {
      napi_valuetype codeType = napi_undefined;
      if (napi_typeof(env, codeVal, &codeType) == napi_ok) {
        if (codeType == napi_string) {
          std::string code = readNapiString(env, codeVal);
          if (!code.empty()) {
            result.code = std::move(code);
          }
        } else if (codeType == napi_number) {
          double num = 0.0;
          if (napi_get_value_double(env, codeVal, &num) == napi_ok) {
            result.code = formatDouble(num);
          }
        }
      }
    }
    clearPendingNapiException(env);

    napi_value msgVal = nullptr;
    if (napi_get_named_property(env, errVal, "message", &msgVal) == napi_ok &&
        msgVal != nullptr) {
      napi_valuetype msgType = napi_undefined;
      if (napi_typeof(env, msgVal, &msgType) == napi_ok && msgType == napi_string) {
        result.message = readNapiString(env, msgVal);
      }
    }
    clearPendingNapiException(env);
  } else {
    clearPendingNapiException(env);
  }

  if (result.message.empty()) {
    napi_value coerced = nullptr;
    if (napi_coerce_to_string(env, errVal, &coerced) == napi_ok && coerced != nullptr) {
      result.message = readNapiString(env, coerced);
    }
    clearPendingNapiException(env);
  }
  if (result.message.empty()) {
    result.message = "Native module error";
  }
  return result;
}

facebook::jsi::Value makeJSIError(
    facebook::jsi::Runtime& rt,
    const std::string& code,
    const std::string& message) {
  auto errCtor = rt.global().getPropertyAsFunction(rt, "Error");
  auto errObj = errCtor
      .callAsConstructor(rt, facebook::jsi::String::createFromUtf8(rt, message))
      .asObject(rt);
  errObj.setProperty(rt, "code", facebook::jsi::String::createFromUtf8(rt, code));
  return facebook::jsi::Value(rt, std::move(errObj));
}

} // namespace expo_harmony
