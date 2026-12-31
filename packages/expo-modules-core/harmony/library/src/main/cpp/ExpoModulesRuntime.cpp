#include "ExpoModulesRuntime.h"
#include "EventEmitter.h"
#include "ExpoCppRegistry.h"
#include "JSIUtils.h"
#include "LazyObject.h"
#include "NativeModule.h"
#include "SharedObject.h"
#include "SharedRef.h"
#ifdef EXPO_WITH_WORKLETS
#include "WorkletsModule.h"
#include "worklets/WorkletRuntime/WorkletRuntime.h"
#endif
#include <fcntl.h>
#include <glog/logging.h>
#include <react/bridging/LongLivedObject.h>
#include <sys/random.h>
#include <unistd.h>
#include <array>
#include <cerrno>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <memory>
#include <optional>
#include <stdexcept>
#include <unordered_set>

namespace expo_harmony {
namespace {

namespace jsi = facebook::jsi;

napi_value callArkTSMethodRaw(
    napi_env env,
    const NapiRef& ref,
    const char* methodName,
    size_t argc,
    napi_value* argv,
    std::optional<ExpoNativeError>& outError);

template <typename Fn>
void runOnArkTSThreadSync(const std::shared_ptr<ExpoRuntimeState>& state, Fn&& fn) {
  if (state->taskExecutor->isOnTaskThread(state->turboModuleThread)) {
    fn();
  } else {
    state->taskExecutor->runSyncTask(state->turboModuleThread, std::forward<Fn>(fn));
  }
}

bool isObjectReleased(const std::shared_ptr<ExpoRuntimeState>& state, long objectId) {
  if (!state || objectId <= 0) {
    return true;
  }
  std::lock_guard<std::mutex> lock(state->releasedMutex);
  return state->releasedObjectIds.count(objectId) > 0;
}

void markObjectReleased(const std::shared_ptr<ExpoRuntimeState>& state, long objectId) {
  if (!state || objectId <= 0) {
    return;
  }
  std::lock_guard<std::mutex> lock(state->releasedMutex);
  state->releasedObjectIds.insert(objectId);
}

#ifdef EXPO_WITH_WORKLETS
class WorkletCallInvoker final : public facebook::react::CallInvoker {
 public:
  using facebook::react::CallInvoker::invokeAsync;
  using facebook::react::CallInvoker::invokeSync;

  explicit WorkletCallInvoker(std::weak_ptr<worklets::WorkletRuntime> weakRuntime)
      : m_weakRuntime(std::move(weakRuntime)) {}

  void invokeAsync(facebook::react::CallFunc&& func) noexcept override {
    auto rt = m_weakRuntime.lock();
    if (!rt) {
      return;
    }
    rt->schedule([func = std::move(func)](facebook::jsi::Runtime& uiRt) mutable {
      func(uiRt);
    });
  }

  void invokeSync(facebook::react::CallFunc&& func) override {
    auto rt = m_weakRuntime.lock();
    if (!rt) {
      return;
    }
    rt->runSync([&func](facebook::jsi::Runtime& uiRt) {
      func(uiRt);
    });
  }

 private:
  std::weak_ptr<worklets::WorkletRuntime> m_weakRuntime;
};
#endif

std::string readNapiStringField(napi_env env, napi_value obj, const char* fieldName) {
  napi_value val = nullptr;
  if (napi_get_named_property(env, obj, fieldName, &val) != napi_ok || val == nullptr) {
    clearPendingNapiException(env);
    return "";
  }
  napi_valuetype type = napi_undefined;
  if (napi_typeof(env, val, &type) != napi_ok || type != napi_string) {
    clearPendingNapiException(env);
    return "";
  }
  size_t length = 0;
  if (napi_get_value_string_utf8(env, val, nullptr, 0, &length) != napi_ok) {
    clearPendingNapiException(env);
    return "";
  }
  std::string out(length, '\0');
  if (length > 0) {
    napi_get_value_string_utf8(env, val, out.data(), length + 1, &length);
  }
  return out;
}

double readNapiNumberField(napi_env env, napi_value obj, const char* fieldName) {
  napi_value val = nullptr;
  if (napi_get_named_property(env, obj, fieldName, &val) != napi_ok || val == nullptr) {
    clearPendingNapiException(env);
    return 0.0;
  }
  double out = 0.0;
  if (napi_get_value_double(env, val, &out) != napi_ok) {
    clearPendingNapiException(env);
    return 0.0;
  }
  return out;
}

ExpoSharedObjectRef parseSharedObjectMetadata(napi_env env, napi_value metadataObj) {
  ExpoSharedObjectRef ref;
  ref.objectId = static_cast<long>(readNapiNumberField(env, metadataObj, "objectId"));
  ref.moduleName = readNapiStringField(env, metadataObj, "moduleName");
  ref.className = readNapiStringField(env, metadataObj, "className");
  ref.nativeRefType = readNapiStringField(env, metadataObj, "nativeRefType");
  double pressure = readNapiNumberField(env, metadataObj, "memoryPressure");
  ref.memoryPressure = pressure > 0.0 ? static_cast<int32_t>(std::floor(pressure)) : 0;
  return ref;
}

ExpoNapiBridgeHooks makeNapiHooks(
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::string& fallbackModuleName,
    const std::string& fallbackClassName) {
  ExpoNapiBridgeHooks hooks;
  hooks.resolveSharedObject = [state](napi_env env, long objectId) -> napi_value {
    if (!state || state->destroyed.load() || !state->arkTSRegistryRef) {
      throw ExpoNativeException("ERR_MODULE_DESTROYED", "Expo native runtime destroyed");
    }
    napi_value idArg = nullptr;
    napi_create_double(env, static_cast<double>(objectId), &idArg);
    std::optional<ExpoNativeError> err;
    napi_value resolved = callArkTSMethodRaw(
        env, state->arkTSRegistryRef, "resolveSharedObjectDirect", 1, &idArg, err);
    if (err) {
      throw ExpoNativeException(err->code, err->message);
    }
    if (resolved == nullptr) {
      throw ExpoNativeException(
          "ERR_SHARED_OBJECT_RELEASED",
          "Unable to find the native shared object associated with given JavaScript object");
    }
    return resolved;
  };
  hooks.registerSharedObject =
      [state, fallbackModuleName, fallbackClassName](
          napi_env env, napi_value nativeObj) -> ExpoSharedObjectRef {
    if (!state || state->destroyed.load() || !state->arkTSRegistryRef) {
      throw ExpoNativeException("ERR_MODULE_DESTROYED", "Expo native runtime destroyed");
    }
    napi_value argv[3] = {nativeObj, nullptr, nullptr};
    napi_create_string_utf8(
        env, fallbackModuleName.data(), fallbackModuleName.size(), &argv[1]);
    napi_create_string_utf8(
        env, fallbackClassName.data(), fallbackClassName.size(), &argv[2]);
    std::optional<ExpoNativeError> err;
    napi_value meta = callArkTSMethodRaw(
        env, state->arkTSRegistryRef, "registerSharedObjectDirect", 3, argv, err);
    if (err) {
      throw ExpoNativeException(err->code, err->message);
    }
    if (meta == nullptr) {
      throw ExpoNativeException("ERR_HARMONY_MODULE", "Failed to register native SharedObject");
    }
    return parseSharedObjectMetadata(env, meta);
  };
  return hooks;
}

expo::SharedObject::ObjectReleaser makeSharedObjectReleaser(
    const std::shared_ptr<ExpoRuntimeState>& state) {
  std::weak_ptr<ExpoRuntimeState> weakState(state);
  return [weakState](const expo::SharedObject::ObjectId objectId) {
    if (objectId <= 0) {
      return;
    }
    auto aliveState = weakState.lock();
    if (!aliveState || aliveState->destroyed.load()) {
      return;
    }
    markObjectReleased(aliveState, objectId);
    if (aliveState->taskExecutor) {
      aliveState->taskExecutor->runTask(
          aliveState->turboModuleThread,
          [aliveState, objectId]() {
            if (aliveState->destroyed.load() || !aliveState->arkTSRegistryRef) {
              return;
            }
            NapiHandleScope scope(aliveState->env);
            napi_value idArg = nullptr;
            napi_create_double(aliveState->env, static_cast<double>(objectId), &idArg);
            std::optional<ExpoNativeError> err;
            callArkTSMethodRaw(
                aliveState->env,
                aliveState->arkTSRegistryRef,
                "releaseObject",
                1,
                &idArg,
                err);
            if (err) {
              LOG(WARNING) << "ExpoModulesRuntime releaseObject failed for id=" << objectId
                           << ": " << err->message;
            }
          });
    }
    if (aliveState->rnContext && aliveState->rnContext->jsInvoker) {
      std::weak_ptr<ExpoJSRuntimeContext> weakRnCtx(aliveState->rnContext);
      aliveState->rnContext->jsInvoker->invokeAsync([weakState, weakRnCtx, objectId]() {
        auto stateNow = weakState.lock();
        auto rnCtx = weakRnCtx.lock();
        if (!stateNow || stateNow->destroyed.load() || !rnCtx || rnCtx->jsiReleased.load() ||
            rnCtx->runtime == nullptr) {
          return;
        }
        std::shared_ptr<jsi::WeakObject> removed;
        {
          std::lock_guard<std::mutex> lock(rnCtx->jsiMutex);
          auto it = rnCtx->sharedObjects.find(objectId);
          if (it != rnCtx->sharedObjects.end()) {
            removed = std::move(it->second);
            rnCtx->sharedObjects.erase(it);
          }
        }
      });
    }
    std::shared_ptr<ExpoJSRuntimeContext> uiCtx;
    {
      std::lock_guard<std::mutex> lock(aliveState->uiInstallMutex);
      uiCtx = aliveState->uiContext;
    }
    if (uiCtx && uiCtx->jsInvoker) {
      std::weak_ptr<ExpoJSRuntimeContext> weakUiCtx(uiCtx);
      uiCtx->jsInvoker->invokeAsync([weakState, weakUiCtx, objectId]() {
        auto stateNow = weakState.lock();
        auto lockedUi = weakUiCtx.lock();
        if (!stateNow || stateNow->destroyed.load() || !lockedUi || lockedUi->jsiReleased.load() ||
            lockedUi->runtime == nullptr) {
          return;
        }
        std::shared_ptr<jsi::WeakObject> removed;
        {
          std::lock_guard<std::mutex> lock(lockedUi->jsiMutex);
          auto it = lockedUi->sharedObjects.find(objectId);
          if (it != lockedUi->sharedObjects.end()) {
            removed = std::move(it->second);
            lockedUi->sharedObjects.erase(it);
          }
        }
      });
    }
  };
}

void bindSharedObjectInstance(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx,
    jsi::Object& instance,
    const ExpoSharedObjectRef& ref,
    bool owning) {
  expo::SharedObject::ObjectReleaser releaser = owning
      ? makeSharedObjectReleaser(state)
      : expo::SharedObject::ObjectReleaser([](const expo::SharedObject::ObjectId) {});
  auto nativeState = std::make_shared<expo::SharedObject::NativeState>(
      ref.objectId, std::move(releaser));
  instance.setNativeState(rt, std::move(nativeState));
  if (ref.memoryPressure > 0) {
    instance.setExternalMemoryPressure(rt, static_cast<size_t>(ref.memoryPressure));
  }
  if (!ref.nativeRefType.empty()) {
    jsi::Object desc(rt);
    desc.setProperty(rt, "value", jsi::String::createFromUtf8(rt, ref.nativeRefType));
    desc.setProperty(rt, "enumerable", jsi::Value(true));
    desc.setProperty(rt, "configurable", jsi::Value(true));
    desc.setProperty(rt, "writable", jsi::Value(false));
    expo::common::defineProperty(rt, &instance, "nativeRefType", std::move(desc));
  }
  auto weakRef = std::make_shared<jsi::WeakObject>(rt, instance);
  std::shared_ptr<jsi::WeakObject> replaced;
  {
    std::lock_guard<std::mutex> lock(rtCtx->jsiMutex);
    if (!rtCtx->jsiReleased.load()) {
      auto& slot = rtCtx->sharedObjects[ref.objectId];
      replaced = std::move(slot);
      slot = std::move(weakRef);
    }
  }
}

jsi::Value wrapSharedObjectInstance(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx,
    const ExpoSharedObjectRef& ref) {
  if (!state || !rtCtx || rtCtx->jsiReleased.load() || ref.objectId <= 0) {
    return jsi::Value::undefined();
  }
  std::shared_ptr<jsi::WeakObject> existingWeak;
  {
    std::lock_guard<std::mutex> lock(rtCtx->jsiMutex);
    auto existingIt = rtCtx->sharedObjects.find(ref.objectId);
    if (existingIt != rtCtx->sharedObjects.end()) {
      existingWeak = existingIt->second;
    }
  }
  if (existingWeak) {
    jsi::Value existing = existingWeak->lock(rt);
    if (existing.isObject()) {
      return existing;
    }
  }

  std::shared_ptr<jsi::Function> ctorPtr;
  if (!ref.moduleName.empty() && !ref.className.empty()) {
    std::string classKey = ref.moduleName + "." + ref.className;
    {
      std::lock_guard<std::mutex> lock(rtCtx->jsiMutex);
      auto ctorIt = rtCtx->classConstructors.find(classKey);
      if (ctorIt != rtCtx->classConstructors.end()) {
        ctorPtr = ctorIt->second;
      }
    }
    if (!ctorPtr) {
      auto expoVal = rt.global().getProperty(rt, "expo");
      if (expoVal.isObject()) {
        auto modulesVal = expoVal.asObject(rt).getProperty(rt, "modules");
        if (modulesVal.isObject()) {
          auto modVal = modulesVal.asObject(rt).getProperty(rt, ref.moduleName.c_str());
          if (modVal.isObject()) {
            (void)modVal.asObject(rt).getProperty(rt, ref.className.c_str());
          }
        }
      }
      std::lock_guard<std::mutex> lock(rtCtx->jsiMutex);
      auto ctorIt = rtCtx->classConstructors.find(classKey);
      if (ctorIt != rtCtx->classConstructors.end()) {
        ctorPtr = ctorIt->second;
      }
    }
  }

  jsi::Object proto = ctorPtr
      ? ctorPtr->getPropertyAsObject(rt, "prototype")
      : (!ref.nativeRefType.empty()
             ? expo::SharedRef::getBaseClass(rt)
             : expo::SharedObject::getBaseClass(rt))
            .getPropertyAsObject(rt, "prototype");
  jsi::Object instance = expo::common::createObjectWithPrototype(rt, &proto);
  bindSharedObjectInstance(rt, state, rtCtx, instance, ref, !rtCtx->isWorkletRuntime);
  return jsi::Value(rt, std::move(instance));
}

ExpoJSIBridgeHooks makeJSIHooks(
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx) {
  ExpoJSIBridgeHooks hooks;
  hooks.wrapSharedObject = [state, rtCtx](jsi::Runtime& rt, const ExpoSharedObjectRef& ref) {
    return wrapSharedObjectInstance(rt, state, rtCtx, ref);
  };
  return hooks;
}

long extractSharedObjectId(jsi::Runtime& rt, const jsi::Value& thisVal) {
  if (!thisVal.isObject()) {
    return 0;
  }
  jsi::Object obj = thisVal.getObject(rt);
  if (obj.hasNativeState<expo::SharedObject::NativeState>(rt)) {
    auto ns = obj.getNativeState<expo::SharedObject::NativeState>(rt);
    if (ns && ns->objectId > 0) {
      return ns->objectId;
    }
  }
  if (obj.hasProperty(rt, "__expo_shared_object_id__")) {
    auto idVal = obj.getProperty(rt, "__expo_shared_object_id__");
    if (idVal.isNumber()) {
      double d = idVal.getNumber();
      if (std::isfinite(d) && d > 0.0 && std::floor(d) == d && d <= 9007199254740991.0) {
        return static_cast<long>(d);
      }
    }
  }
  return 0;
}

jsi::Value makeRejectedPromise(jsi::Runtime& rt, const std::string& code, const std::string& message) {
  auto promiseCtor = rt.global().getPropertyAsFunction(rt, "Promise");
  return promiseCtor.getPropertyAsFunction(rt, "reject").callWithThis(
      rt, promiseCtor, makeJSIError(rt, code, message));
}

struct ExpoPromise final : public facebook::react::LongLivedObject {
  jsi::Function resolve;
  jsi::Function reject;
  std::atomic<bool> settled{false};

  ExpoPromise(jsi::Runtime& rt, jsi::Function res, jsi::Function rej)
      : LongLivedObject(rt), resolve(std::move(res)), reject(std::move(rej)) {}
};

void settleExpoPromise(
    const std::weak_ptr<ExpoRuntimeState>& weakState,
    const std::weak_ptr<ExpoJSRuntimeContext>& weakRtCtx,
    const std::weak_ptr<ExpoPromise>& weakPromise,
    const std::shared_ptr<CallbackGuard>& guard,
    const std::function<void(jsi::Runtime&, const std::shared_ptr<ExpoPromise>&)>& fn) {
  auto state = weakState.lock();
  auto rtCtx = weakRtCtx.lock();
  if (!state || state->destroyed.load() || !rtCtx || rtCtx->jsiReleased.load() ||
      rtCtx->runtime == nullptr) {
    guard->abandon();
    return;
  }
  auto promise = weakPromise.lock();
  if (!promise || guard->isCancelled() || promise->settled.exchange(true)) {
    return;
  }
  struct ReleaseOnExit {
    std::shared_ptr<CallbackGuard> guard;
    ~ReleaseOnExit() {
      guard->release();
    }
  } onExit{guard};
  fn(*rtCtx->runtime, promise);
}

struct AsyncCallbackContext {
  std::weak_ptr<ExpoRuntimeState> weakState;
  std::weak_ptr<ExpoJSRuntimeContext> weakRtCtx;
  std::weak_ptr<ExpoPromise> weakPromise;
  std::shared_ptr<CallbackGuard> guard;
  bool isReject = false;
  std::string fallbackModuleName;
  std::string fallbackClassName;
};

napi_value onAsyncPromiseCallback(napi_env env, napi_callback_info info) {
  NapiHandleScope scope(env);
  size_t argc = 1;
  napi_value argv[1] = {nullptr};
  void* rawData = nullptr;
  napi_get_cb_info(env, info, &argc, argv, nullptr, &rawData);
  auto* ctx = static_cast<AsyncCallbackContext*>(rawData);
  if (ctx == nullptr) {
    napi_value undef = nullptr;
    napi_get_undefined(env, &undef);
    return undef;
  }
  auto state = ctx->weakState.lock();
  auto rtCtx = ctx->weakRtCtx.lock();
  if (!state || state->destroyed.load() || !rtCtx || rtCtx->jsiReleased.load() ||
      !rtCtx->jsInvoker) {
    if (ctx->guard) {
      ctx->guard->abandon();
    }
    napi_value undef = nullptr;
    napi_get_undefined(env, &undef);
    return undef;
  }
  if (ctx->isReject) {
    ExpoNativeError err = extractNapiError(env, argc > 0 ? argv[0] : nullptr);
    rtCtx->jsInvoker->invokeAsync(
        [weakState = ctx->weakState,
         weakRtCtx = ctx->weakRtCtx,
         weakPromise = ctx->weakPromise,
         guard = ctx->guard,
         err = std::move(err)]() {
          settleExpoPromise(
              weakState, weakRtCtx, weakPromise, guard,
              [&err](jsi::Runtime& rt, const std::shared_ptr<ExpoPromise>& p) {
                p->reject.call(rt, makeJSIError(rt, err.code, err.message));
              });
        });
  } else {
    try {
      ExpoNapiBridgeHooks napiHooks =
          makeNapiHooks(state, ctx->fallbackModuleName, ctx->fallbackClassName);
      ExpoValue value = argc > 0
          ? napiToExpoValue(env, argv[0], 0, &napiHooks)
          : ExpoValue::undefined();
      rtCtx->jsInvoker->invokeAsync(
          [weakState = ctx->weakState,
           weakRtCtx = ctx->weakRtCtx,
           weakPromise = ctx->weakPromise,
           guard = ctx->guard,
           value = std::move(value)]() {
            settleExpoPromise(
                weakState, weakRtCtx, weakPromise, guard,
                [weakState, weakRtCtx, &value](jsi::Runtime& rt, const std::shared_ptr<ExpoPromise>& p) {
                  auto s = weakState.lock();
                  auto c = weakRtCtx.lock();
                  if (!s || !c) {
                    return;
                  }
                  try {
                    ExpoJSIBridgeHooks jsiHooks = makeJSIHooks(s, c);
                    p->resolve.call(rt, expoValueToJSI(rt, value, &jsiHooks));
                  } catch (const ExpoNativeException& e) {
                    p->reject.call(rt, makeJSIError(rt, e.code, e.what()));
                  } catch (const std::exception& e) {
                    p->reject.call(rt, makeJSIError(rt, "ERR_HARMONY_MODULE", e.what()));
                  }
                });
          });
    } catch (const ExpoNativeException& e) {
      std::string code = e.code;
      std::string msg = e.what();
      rtCtx->jsInvoker->invokeAsync(
          [weakState = ctx->weakState,
           weakRtCtx = ctx->weakRtCtx,
           weakPromise = ctx->weakPromise,
           guard = ctx->guard,
           code = std::move(code),
           msg = std::move(msg)]() {
            settleExpoPromise(
                weakState, weakRtCtx, weakPromise, guard,
                [&code, &msg](jsi::Runtime& rt, const std::shared_ptr<ExpoPromise>& p) {
                  p->reject.call(rt, makeJSIError(rt, code, msg));
                });
          });
    } catch (const std::exception& e) {
      std::string msg = e.what();
      rtCtx->jsInvoker->invokeAsync(
          [weakState = ctx->weakState,
           weakRtCtx = ctx->weakRtCtx,
           weakPromise = ctx->weakPromise,
           guard = ctx->guard,
           msg = std::move(msg)]() {
            settleExpoPromise(
                weakState, weakRtCtx, weakPromise, guard,
                [&msg](jsi::Runtime& rt, const std::shared_ptr<ExpoPromise>& p) {
                  p->reject.call(rt, makeJSIError(rt, "ERR_HARMONY_MODULE", msg));
                });
          });
    }
  }
  napi_value undef = nullptr;
  napi_get_undefined(env, &undef);
  return undef;
}

napi_value createManagedNapiCallback(
    napi_env env,
    const char* name,
    AsyncCallbackContext ctxData) {
  auto* holder = new AsyncCallbackContext(std::move(ctxData));
  napi_value fn = nullptr;
  if (napi_create_function(
          env, name, NAPI_AUTO_LENGTH, onAsyncPromiseCallback, holder, &fn) != napi_ok ||
      fn == nullptr) {
    delete holder;
    clearPendingNapiException(env);
    throw std::runtime_error("Failed to create NAPI Promise callback");
  }
  if (napi_add_finalizer(
          env,
          fn,
          holder,
          [](napi_env /*env*/, void* data, void* /*hint*/) {
            delete static_cast<AsyncCallbackContext*>(data);
          },
          nullptr,
          nullptr) != napi_ok) {
    clearPendingNapiException(env);
  }
  return fn;
}

struct EventEmitterHolder {
  std::weak_ptr<ExpoRuntimeState> weakState;
};

napi_value onNativeModuleEvent(napi_env env, napi_callback_info info) {
  NapiHandleScope scope(env);
  size_t argc = 3;
  napi_value argv[3] = {nullptr, nullptr, nullptr};
  void* rawData = nullptr;
  napi_get_cb_info(env, info, &argc, argv, nullptr, &rawData);
  auto* holder = static_cast<EventEmitterHolder*>(rawData);
  napi_value undef = nullptr;
  napi_get_undefined(env, &undef);
  if (holder == nullptr || argc < 2) {
    return undef;
  }
  auto state = holder->weakState.lock();
  if (!state || state->destroyed.load() || !state->rnContext || !state->rnContext->jsInvoker) {
    return undef;
  }
  try {
    ExpoValue modNameVal = napiToExpoValue(env, argv[0]);
    ExpoValue evtNameVal = napiToExpoValue(env, argv[1]);
    if (!modNameVal.isString() || !evtNameVal.isString()) {
      return undef;
    }
    std::string moduleName = std::get<std::string>(modNameVal.data);
    std::string eventName = std::get<std::string>(evtNameVal.data);
    ExpoNapiBridgeHooks napiHooks = makeNapiHooks(state, moduleName, "");
    ExpoValue payload = argc >= 3
        ? napiToExpoValue(env, argv[2], 0, &napiHooks)
        : ExpoValue::undefined();
    auto rnCtx = state->rnContext;
    std::weak_ptr<ExpoRuntimeState> weakState(state);
    std::weak_ptr<ExpoJSRuntimeContext> weakRnCtx(rnCtx);
    rnCtx->jsInvoker->invokeAsync(
        [weakState,
         weakRnCtx,
         moduleName = std::move(moduleName),
         eventName = std::move(eventName),
         payload = std::move(payload)]() {
          auto stateNow = weakState.lock();
          auto ctxNow = weakRnCtx.lock();
          if (!stateNow || stateNow->destroyed.load() || !ctxNow || ctxNow->jsiReleased.load() ||
              ctxNow->runtime == nullptr) {
            return;
          }
          std::shared_ptr<jsi::Object> modObj;
          {
            std::lock_guard<std::mutex> lock(ctxNow->jsiMutex);
            auto it = ctxNow->moduleInstances.find(moduleName);
            if (it != ctxNow->moduleInstances.end()) {
              modObj = it->second;
            }
          }
          if (!modObj) {
            return;
          }
          jsi::Runtime& rt = *ctxNow->runtime;
          ExpoJSIBridgeHooks jsiHooks = makeJSIHooks(stateNow, ctxNow);
          jsi::Value jsPayload = expoValueToJSI(rt, payload, &jsiHooks);
          expo::EventEmitter::emitEvent(rt, *modObj, eventName, &jsPayload, 1);
        });
  } catch (const std::exception& e) {
    LOG(WARNING) << "ExpoModulesRuntime event delivery failed: " << e.what();
  }
  return undef;
}

napi_value onSharedObjectEvent(napi_env env, napi_callback_info info) {
  NapiHandleScope scope(env);
  size_t argc = 4;
  napi_value argv[4] = {nullptr, nullptr, nullptr, nullptr};
  void* rawData = nullptr;
  napi_get_cb_info(env, info, &argc, argv, nullptr, &rawData);
  auto* holder = static_cast<EventEmitterHolder*>(rawData);
  napi_value undef = nullptr;
  napi_get_undefined(env, &undef);
  if (holder == nullptr || argc < 2) {
    return undef;
  }
  auto state = holder->weakState.lock();
  if (!state || state->destroyed.load() || !state->rnContext || !state->rnContext->jsInvoker) {
    return undef;
  }
  try {
    double idDouble = 0.0;
    if (napi_get_value_double(env, argv[0], &idDouble) != napi_ok || idDouble <= 0.0) {
      clearPendingNapiException(env);
      return undef;
    }
    long objectId = static_cast<long>(idDouble);
    ExpoValue evtNameVal = napiToExpoValue(env, argv[1]);
    if (!evtNameVal.isString()) {
      return undef;
    }
    std::string eventName = std::get<std::string>(evtNameVal.data);
    bool hasPayload = false;
    if (argc >= 4) {
      if (napi_get_value_bool(env, argv[3], &hasPayload) != napi_ok) {
        clearPendingNapiException(env);
        hasPayload = false;
      }
    } else if (argc >= 3) {
      napi_valuetype type = napi_undefined;
      if (napi_typeof(env, argv[2], &type) == napi_ok && type != napi_undefined) {
        hasPayload = true;
      }
    }
    ExpoNapiBridgeHooks napiHooks = makeNapiHooks(state, "", "");
    ExpoValue payload = (hasPayload && argc >= 3)
        ? napiToExpoValue(env, argv[2], 0, &napiHooks)
        : ExpoValue::undefined();
    auto rnCtx = state->rnContext;
    std::weak_ptr<ExpoRuntimeState> weakState(state);
    std::weak_ptr<ExpoJSRuntimeContext> weakRnCtx(rnCtx);
    rnCtx->jsInvoker->invokeAsync(
        [weakState,
         weakRnCtx,
         objectId,
         eventName = std::move(eventName),
         hasPayload,
         payload = std::move(payload)]() {
          auto stateNow = weakState.lock();
          auto ctxNow = weakRnCtx.lock();
          if (!stateNow || stateNow->destroyed.load() || !ctxNow || ctxNow->jsiReleased.load() ||
              ctxNow->runtime == nullptr) {
            return;
          }
          std::shared_ptr<jsi::WeakObject> targetWeak;
          {
            std::lock_guard<std::mutex> lock(ctxNow->jsiMutex);
            auto it = ctxNow->sharedObjects.find(objectId);
            if (it != ctxNow->sharedObjects.end()) {
              targetWeak = it->second;
            }
          }
          if (!targetWeak) {
            return;
          }
          jsi::Runtime& rt = *ctxNow->runtime;
          jsi::Value targetVal = targetWeak->lock(rt);
          if (!targetVal.isObject()) {
            return;
          }
          jsi::Object targetObj = targetVal.getObject(rt);
          if (hasPayload) {
            ExpoJSIBridgeHooks jsiHooks = makeJSIHooks(stateNow, ctxNow);
            jsi::Value jsPayload = expoValueToJSI(rt, payload, &jsiHooks);
            expo::EventEmitter::emitEvent(rt, targetObj, eventName, &jsPayload, 1);
          } else {
            expo::EventEmitter::emitEvent(rt, targetObj, eventName, nullptr, 0);
          }
        });
  } catch (const std::exception& e) {
    LOG(WARNING) << "ExpoModulesRuntime SharedObject event delivery failed: " << e.what();
  }
  return undef;
}

napi_value callArkTSMethodRaw(
    napi_env env,
    const NapiRef& ref,
    const char* methodName,
    size_t argc,
    napi_value* argv,
    std::optional<ExpoNativeError>& outError) {
  ArkJS arkJS(env);
  napi_value target = arkJS.getReferenceValue(ref);
  napi_value fn = nullptr;
  if (napi_get_named_property(env, target, methodName, &fn) != napi_ok || fn == nullptr) {
    bool pending = false;
    napi_is_exception_pending(env, &pending);
    if (pending) {
      napi_value errVal = nullptr;
      napi_get_and_clear_last_exception(env, &errVal);
      outError = extractNapiError(env, errVal);
    } else {
      outError = ExpoNativeError{"ERR_UNKNOWN_METHOD", std::string("Missing method: ") + methodName};
    }
    return nullptr;
  }
  napi_value result = nullptr;
  napi_status status = napi_call_function(env, target, fn, argc, argv, &result);
  bool pending = false;
  napi_is_exception_pending(env, &pending);
  if (pending || status != napi_ok) {
    if (pending) {
      napi_value errVal = nullptr;
      napi_get_and_clear_last_exception(env, &errVal);
      outError = extractNapiError(env, errVal);
    } else {
      outError = ExpoNativeError{"ERR_HARMONY_MODULE", std::string("Failed calling ") + methodName};
    }
    return nullptr;
  }
  return result;
}

void observeEventSync(
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::string& moduleName,
    const std::string& eventName,
    bool active) {
  if (!state || state->destroyed.load() || !state->taskExecutor) {
    return;
  }
  runOnArkTSThreadSync(
      state,
      [state, &moduleName, &eventName, active]() {
        if (state->destroyed.load() || !state->arkTSRegistryRef) {
          return;
        }
        NapiHandleScope scope(state->env);
        napi_value argv[3] = {nullptr, nullptr, nullptr};
        napi_create_string_utf8(state->env, moduleName.data(), moduleName.size(), &argv[0]);
        napi_create_string_utf8(state->env, eventName.data(), eventName.size(), &argv[1]);
        napi_get_boolean(state->env, active, &argv[2]);
        std::optional<ExpoNativeError> err;
        callArkTSMethodRaw(state->env, state->arkTSRegistryRef, "observe", 3, argv, err);
        if (err) {
          LOG(WARNING) << "ExpoModulesRuntime observe failed for " << moduleName << "."
                       << eventName << ": " << err->message;
        }
      });
}

void observeSharedObjectEventSync(
    const std::shared_ptr<ExpoRuntimeState>& state,
    long objectId,
    const std::string& eventName,
    bool active) {
  if (!state || objectId <= 0 || state->destroyed.load() || !state->taskExecutor) {
    return;
  }
  runOnArkTSThreadSync(
      state,
      [state, objectId, &eventName, active]() {
        if (state->destroyed.load() || !state->arkTSRegistryRef) {
          return;
        }
        NapiHandleScope scope(state->env);
        napi_value argv[3] = {nullptr, nullptr, nullptr};
        napi_create_double(state->env, static_cast<double>(objectId), &argv[0]);
        napi_create_string_utf8(state->env, eventName.data(), eventName.size(), &argv[1]);
        napi_get_boolean(state->env, active, &argv[2]);
        std::optional<ExpoNativeError> err;
        callArkTSMethodRaw(
            state->env, state->arkTSRegistryRef, "observeSharedObjectDirect", 3, argv, err);
        if (err) {
          LOG(WARNING) << "ExpoModulesRuntime observeSharedObject failed for id=" << objectId
                       << "." << eventName << ": " << err->message;
        }
      });
}

jsi::Value resolveSharedObjectInWorklet(
    jsi::Runtime& callRt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx,
    long objectId) {
  if (!state || !rtCtx || state->destroyed.load() || !state->taskExecutor) {
    throw jsi::JSError(callRt, "__resolveInWorklet: runtime has been destroyed");
  }
  if (objectId <= 0 || isObjectReleased(state, objectId)) {
    std::shared_ptr<jsi::WeakObject> removed;
    {
      std::lock_guard<std::mutex> lock(rtCtx->jsiMutex);
      auto it = rtCtx->sharedObjects.find(objectId);
      if (it != rtCtx->sharedObjects.end()) {
        removed = std::move(it->second);
        rtCtx->sharedObjects.erase(it);
      }
    }
    throw jsi::JSError(
        callRt,
        "SharedObject with id '" + std::to_string(objectId) + "' not found in the registry");
  }
  std::optional<ExpoSharedObjectRef> resolvedRef;
  std::optional<ExpoNativeError> error;
  runOnArkTSThreadSync(
      state,
      [state, objectId, &resolvedRef, &error]() {
        if (state->destroyed.load() || !state->arkTSRegistryRef) {
          error = ExpoNativeError{"ERR_MODULE_DESTROYED", "Expo native runtime destroyed"};
          return;
        }
        NapiHandleScope scope(state->env);
        napi_value idArg = nullptr;
        napi_create_double(state->env, static_cast<double>(objectId), &idArg);
        napi_value rawMeta = callArkTSMethodRaw(
            state->env,
            state->arkTSRegistryRef,
            "resolveSharedObjectMetadataDirect",
            1,
            &idArg,
            error);
        if (error || rawMeta == nullptr) {
          return;
        }
        napi_valuetype type = napi_undefined;
        if (napi_typeof(state->env, rawMeta, &type) == napi_ok && type == napi_object) {
          resolvedRef = parseSharedObjectMetadata(state->env, rawMeta);
        }
      });
  if (error || !resolvedRef || resolvedRef->objectId <= 0) {
    std::shared_ptr<jsi::WeakObject> removed;
    {
      std::lock_guard<std::mutex> lock(rtCtx->jsiMutex);
      auto it = rtCtx->sharedObjects.find(objectId);
      if (it != rtCtx->sharedObjects.end()) {
        removed = std::move(it->second);
        rtCtx->sharedObjects.erase(it);
      }
    }
    throw jsi::JSError(
        callRt,
        "SharedObject with id '" + std::to_string(objectId) + "' not found in the registry");
  }
  return wrapSharedObjectInstance(callRt, state, rtCtx, *resolvedRef);
}

jsi::Value runSyncBridgeCall(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx,
    const std::string& fallbackModuleName,
    const std::string& fallbackClassName,
    const std::function<napi_value(napi_env, const ExpoNapiBridgeHooks&, std::optional<ExpoNativeError>&)>& invoke) {
  if (!state || state->destroyed.load() || !state->taskExecutor || !rtCtx) {
    throw jsi::JSError(rt, makeJSIError(rt, "ERR_MODULE_DESTROYED", "Expo native runtime destroyed"));
  }
  ExpoValue resultValue = ExpoValue::undefined();
  std::optional<ExpoNativeError> error;

  runOnArkTSThreadSync(
      state,
      [state, &fallbackModuleName, &fallbackClassName, &invoke, &resultValue, &error]() {
        if (state->destroyed.load() || !state->arkTSRegistryRef) {
          error = ExpoNativeError{"ERR_MODULE_DESTROYED", "Expo native runtime destroyed"};
          return;
        }
        NapiHandleScope scope(state->env);
        try {
          ExpoNapiBridgeHooks napiHooks =
              makeNapiHooks(state, fallbackModuleName, fallbackClassName);
          napi_value rawResult = invoke(state->env, napiHooks, error);
          if (!error && rawResult != nullptr) {
            resultValue = napiToExpoValue(state->env, rawResult, 0, &napiHooks);
          }
        } catch (const ExpoNativeException& e) {
          error = ExpoNativeError{e.code, e.what()};
        } catch (const std::exception& e) {
          error = ExpoNativeError{"ERR_HARMONY_MODULE", e.what()};
        }
      });

  if (error) {
    throw jsi::JSError(rt, makeJSIError(rt, error->code, error->message));
  }
  ExpoJSIBridgeHooks jsiHooks = makeJSIHooks(state, rtCtx);
  return expoValueToJSI(rt, resultValue, &jsiHooks);
}

jsi::Value runAsyncBridgeCall(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx,
    const std::string& fallbackModuleName,
    const std::string& fallbackClassName,
    std::function<napi_value(napi_env, const ExpoNapiBridgeHooks&, std::optional<ExpoNativeError>&)> invoke) {
  if (!state || state->destroyed.load() || !state->taskExecutor || !rtCtx || !rtCtx->jsInvoker) {
    return makeRejectedPromise(rt, "ERR_MODULE_DESTROYED", "Expo native runtime destroyed");
  }

  auto invokePtr = std::make_shared<
      std::function<napi_value(napi_env, const ExpoNapiBridgeHooks&, std::optional<ExpoNativeError>&)>>(
      std::move(invoke));
  jsi::Function executor = jsi::Function::createFromHostFunction(
      rt,
      jsi::PropNameID::forAscii(rt, "executor"),
      2,
      [state, rtCtx, fallbackModuleName, fallbackClassName, invokePtr](
          jsi::Runtime& rt2,
          const jsi::Value& /*thisVal*/,
          const jsi::Value* pArgs,
          size_t pCount) -> jsi::Value {
        if (pCount < 2) {
          return jsi::Value::undefined();
        }
        auto jsiPromise = std::make_shared<ExpoPromise>(
            rt2,
            pArgs[0].asObject(rt2).asFunction(rt2),
            pArgs[1].asObject(rt2).asFunction(rt2));
        auto guard = std::make_shared<CallbackGuard>(
            std::weak_ptr<facebook::react::LongLivedObject>(jsiPromise));
        if (state->promiseGuardRegistry) {
          state->promiseGuardRegistry->addShared(guard);
        }
        try {
          facebook::react::LongLivedObjectCollection::get(rt2).add(jsiPromise);
          std::weak_ptr<ExpoPromise> weakPromise(jsiPromise);
          std::weak_ptr<ExpoRuntimeState> weakState(state);
          std::weak_ptr<ExpoJSRuntimeContext> weakRtCtx(rtCtx);
          state->taskExecutor->runTask(
              state->turboModuleThread,
              [weakState, weakRtCtx, fallbackModuleName, fallbackClassName, invokePtr, weakPromise, guard]() {
                auto stateNow = weakState.lock();
                auto rtCtxNow = weakRtCtx.lock();
                if (!stateNow || stateNow->destroyed.load() || !stateNow->arkTSRegistryRef ||
                    !rtCtxNow || rtCtxNow->jsiReleased.load() || !rtCtxNow->jsInvoker) {
                  if (rtCtxNow && rtCtxNow->jsInvoker && !rtCtxNow->jsiReleased.load()) {
                    rtCtxNow->jsInvoker->invokeAsync([weakState, weakRtCtx, weakPromise, guard]() {
                      settleExpoPromise(
                          weakState, weakRtCtx, weakPromise, guard,
                          [](jsi::Runtime& rt3, const std::shared_ptr<ExpoPromise>& p) {
                            p->reject.call(
                                rt3, makeJSIError(rt3, "ERR_MODULE_DESTROYED", "Expo native runtime destroyed"));
                          });
                    });
                  } else {
                    guard->abandon();
                  }
                  return;
                }
                NapiHandleScope scope(stateNow->env);
                try {
                  ExpoNapiBridgeHooks napiHooks =
                      makeNapiHooks(stateNow, fallbackModuleName, fallbackClassName);
                  std::optional<ExpoNativeError> error;
                  napi_value result = (*invokePtr)(stateNow->env, napiHooks, error);
                  if (error) {
                    rtCtxNow->jsInvoker->invokeAsync(
                        [weakState, weakRtCtx, weakPromise, guard, err = *error]() {
                          settleExpoPromise(
                              weakState, weakRtCtx, weakPromise, guard,
                              [&err](jsi::Runtime& rt3, const std::shared_ptr<ExpoPromise>& p) {
                                p->reject.call(rt3, makeJSIError(rt3, err.code, err.message));
                              });
                        });
                    return;
                  }
                  bool isPromise = false;
                  if (result != nullptr &&
                      napi_is_promise(stateNow->env, result, &isPromise) == napi_ok &&
                      isPromise) {
                    napi_value thenFn = nullptr;
                    if (napi_get_named_property(stateNow->env, result, "then", &thenFn) != napi_ok ||
                        thenFn == nullptr) {
                      clearPendingNapiException(stateNow->env);
                      throw std::runtime_error("Native Promise missing then()");
                    }
                    napi_value cbArgs[2] = {
                        createManagedNapiCallback(
                            stateNow->env,
                            "expoResolve",
                            AsyncCallbackContext{
                                weakState, weakRtCtx, weakPromise, guard, false, fallbackModuleName, fallbackClassName}),
                        createManagedNapiCallback(
                            stateNow->env,
                            "expoReject",
                            AsyncCallbackContext{
                                weakState, weakRtCtx, weakPromise, guard, true, fallbackModuleName, fallbackClassName}),
                    };
                    napi_value ignored = nullptr;
                    if (napi_call_function(
                            stateNow->env, result, thenFn, 2, cbArgs, &ignored) != napi_ok) {
                      bool pending = false;
                      napi_is_exception_pending(stateNow->env, &pending);
                      ExpoNativeError err{"ERR_HARMONY_MODULE", "Failed to attach Promise handlers"};
                      if (pending) {
                        napi_value errVal = nullptr;
                        napi_get_and_clear_last_exception(stateNow->env, &errVal);
                        err = extractNapiError(stateNow->env, errVal);
                      }
                      rtCtxNow->jsInvoker->invokeAsync(
                          [weakState, weakRtCtx, weakPromise, guard, err = std::move(err)]() {
                            settleExpoPromise(
                                weakState, weakRtCtx, weakPromise, guard,
                                [&err](jsi::Runtime& rt3, const std::shared_ptr<ExpoPromise>& p) {
                                  p->reject.call(rt3, makeJSIError(rt3, err.code, err.message));
                                });
                          });
                    }
                    return;
                  }
                  ExpoValue directValue = result != nullptr
                      ? napiToExpoValue(stateNow->env, result, 0, &napiHooks)
                      : ExpoValue::undefined();
                  rtCtxNow->jsInvoker->invokeAsync(
                      [weakState, weakRtCtx, weakPromise, guard, directValue = std::move(directValue)]() {
                        settleExpoPromise(
                            weakState, weakRtCtx, weakPromise, guard,
                            [weakState, weakRtCtx, &directValue](jsi::Runtime& rt3, const std::shared_ptr<ExpoPromise>& p) {
                              auto s = weakState.lock();
                              auto c = weakRtCtx.lock();
                              if (!s || !c) {
                                return;
                              }
                              try {
                                ExpoJSIBridgeHooks jsiHooks = makeJSIHooks(s, c);
                                p->resolve.call(rt3, expoValueToJSI(rt3, directValue, &jsiHooks));
                              } catch (const ExpoNativeException& e) {
                                p->reject.call(rt3, makeJSIError(rt3, e.code, e.what()));
                              } catch (const std::exception& e) {
                                p->reject.call(rt3, makeJSIError(rt3, "ERR_HARMONY_MODULE", e.what()));
                              }
                            });
                      });
                } catch (const ExpoNativeException& e) {
                  std::string code = e.code;
                  std::string msg = e.what();
                  rtCtxNow->jsInvoker->invokeAsync(
                      [weakState, weakRtCtx, weakPromise, guard, code = std::move(code), msg = std::move(msg)]() {
                        settleExpoPromise(
                            weakState, weakRtCtx, weakPromise, guard,
                            [&code, &msg](jsi::Runtime& rt3, const std::shared_ptr<ExpoPromise>& p) {
                              p->reject.call(rt3, makeJSIError(rt3, code, msg));
                            });
                      });
                } catch (const std::exception& e) {
                  std::string msg = e.what();
                  rtCtxNow->jsInvoker->invokeAsync(
                      [weakState, weakRtCtx, weakPromise, guard, msg = std::move(msg)]() {
                        settleExpoPromise(
                            weakState, weakRtCtx, weakPromise, guard,
                            [&msg](jsi::Runtime& rt3, const std::shared_ptr<ExpoPromise>& p) {
                              p->reject.call(rt3, makeJSIError(rt3, "ERR_HARMONY_MODULE", msg));
                            });
                      });
                }
              });
        } catch (...) {
          guard->release();
          throw;
        }
        return jsi::Value::undefined();
      });

  return rt.global()
      .getPropertyAsFunction(rt, "Promise")
      .callAsConstructor(rt, std::move(executor));
}

ExpoValue::Array convertArgs(jsi::Runtime& rt, const jsi::Value* args, size_t count) {
  ExpoValue::Array expoArgs;
  expoArgs.reserve(count);
  for (size_t i = 0; i < count; i++) {
    expoArgs.push_back(jsiToExpoValue(rt, args[i]));
  }
  return expoArgs;
}

jsi::Value invokeModuleSync(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx,
    const std::string& moduleName,
    const std::string& methodName,
    const jsi::Value* args,
    size_t count) {
  ExpoValue argsPayload{convertArgs(rt, args, count)};
  return runSyncBridgeCall(
      rt,
      state,
      rtCtx,
      moduleName,
      "",
      [state, &moduleName, &methodName, &argsPayload](
          napi_env env,
          const ExpoNapiBridgeHooks& hooks,
          std::optional<ExpoNativeError>& error) -> napi_value {
        napi_value argv[3] = {nullptr, nullptr, nullptr};
        napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
        napi_create_string_utf8(env, methodName.data(), methodName.size(), &argv[1]);
        argv[2] = expoValueToNapi(env, argsPayload, &hooks);
        return callArkTSMethodRaw(env, state->arkTSRegistryRef, "callSyncDirect", 3, argv, error);
      });
}

jsi::Value invokeModuleAsync(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx,
    const std::string& moduleName,
    const std::string& methodName,
    ExpoValue::Array expoArgs) {
  auto argsPayload = std::make_shared<ExpoValue>(ExpoValue{std::move(expoArgs)});
  return runAsyncBridgeCall(
      rt,
      state,
      rtCtx,
      moduleName,
      "",
      [state, moduleName, methodName, argsPayload](
          napi_env env,
          const ExpoNapiBridgeHooks& hooks,
          std::optional<ExpoNativeError>& error) -> napi_value {
        napi_value argv[3] = {nullptr, nullptr, nullptr};
        napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
        napi_create_string_utf8(env, methodName.data(), methodName.size(), &argv[1]);
        argv[2] = expoValueToNapi(env, *argsPayload, &hooks);
        return callArkTSMethodRaw(env, state->arkTSRegistryRef, "callAsyncDirect", 3, argv, error);
      });
}

void defineToStringTag(jsi::Runtime& rt, jsi::Object& prototype, const std::string& tag) {
  jsi::Value symbolVal = rt.global().getProperty(rt, "Symbol");
  if (!symbolVal.isObject()) {
    return;
  }
  jsi::Value toStringTag = symbolVal.asObject(rt).getProperty(rt, "toStringTag");
  if (!toStringTag.isSymbol()) {
    return;
  }
  jsi::Object objectClass = rt.global().getPropertyAsObject(rt, "Object");
  jsi::Function defineProp = objectClass.getPropertyAsFunction(rt, "defineProperty");
  jsi::Object descriptor(rt);
  descriptor.setProperty(rt, "value", jsi::String::createFromUtf8(rt, tag));
  descriptor.setProperty(rt, "configurable", jsi::Value(true));
  descriptor.setProperty(rt, "enumerable", jsi::Value(false));
  descriptor.setProperty(rt, "writable", jsi::Value(false));
  defineProp.callWithThis(
      rt,
      objectClass,
      {jsi::Value(rt, prototype), std::move(toStringTag), std::move(descriptor)});
}

void defineManagedProperty(
    jsi::Runtime& rt,
    jsi::Object& target,
    const std::string& propName,
    const std::function<jsi::Value(jsi::Runtime&, const jsi::Value&)>& getter,
    const std::function<void(jsi::Runtime&, const jsi::Value&, const jsi::Value&)>& setter,
    bool hasSetter) {
  jsi::Object descriptor(rt);
  descriptor.setProperty(rt, "enumerable", jsi::Value(true));
  descriptor.setProperty(rt, "configurable", jsi::Value(true));
  jsi::PropNameID getId = jsi::PropNameID::forUtf8(rt, propName);
  descriptor.setProperty(
      rt,
      "get",
      jsi::Function::createFromHostFunction(
          rt,
          getId,
          0,
          [getter](jsi::Runtime& callRt, const jsi::Value& thisVal, const jsi::Value*, size_t) {
            return getter(callRt, thisVal);
          }));
  if (hasSetter) {
    descriptor.setProperty(
        rt,
        "set",
        jsi::Function::createFromHostFunction(
            rt,
            getId,
            1,
            [setter](
                jsi::Runtime& callRt,
                const jsi::Value& thisVal,
                const jsi::Value* args,
                size_t count) {
              jsi::Value val = count >= 1 ? jsi::Value(callRt, args[0]) : jsi::Value::undefined();
              setter(callRt, thisVal, val);
              return jsi::Value::undefined();
            }));
  }
  expo::common::defineProperty(rt, &target, propName.c_str(), std::move(descriptor));
}

std::string generateUuidV4() {
  std::array<uint8_t, 16> bytes{};
  size_t filled = 0;
  while (filled < bytes.size()) {
    ssize_t n = getrandom(bytes.data() + filled, bytes.size() - filled, 0);
    if (n > 0) {
      filled += static_cast<size_t>(n);
    } else if (n < 0 && errno == EINTR) {
      continue;
    } else {
      break;
    }
  }
  if (filled < bytes.size()) {
    int fd = open("/dev/urandom", O_RDONLY);
    if (fd >= 0) {
      while (filled < bytes.size()) {
        ssize_t n = read(fd, bytes.data() + filled, bytes.size() - filled);
        if (n > 0) {
          filled += static_cast<size_t>(n);
        } else if (n < 0 && errno == EINTR) {
          continue;
        } else {
          break;
        }
      }
      close(fd);
    }
  }
  bytes[6] = static_cast<uint8_t>((bytes[6] & 0x0f) | 0x40);
  bytes[8] = static_cast<uint8_t>((bytes[8] & 0x3f) | 0x80);
  char buf[37] = {};
  std::snprintf(
      buf,
      sizeof(buf),
      "%02x%02x%02x%02x-%02x%02x-%02x%02x-%02x%02x-%02x%02x%02x%02x%02x%02x",
      bytes[0], bytes[1], bytes[2], bytes[3],
      bytes[4], bytes[5],
      bytes[6], bytes[7],
      bytes[8], bytes[9],
      bytes[10], bytes[11], bytes[12], bytes[13], bytes[14], bytes[15]);
  return std::string(buf, 36);
}

jsi::Object makeCoreVersionObject(jsi::Runtime& rt, const std::string& version) {
  int major = 0;
  int minor = 0;
  int patch = 0;
  std::sscanf(version.c_str(), "%d.%d.%d", &major, &minor, &patch);
  jsi::Object obj(rt);
  obj.setProperty(rt, "version", jsi::String::createFromUtf8(rt, version));
  obj.setProperty(rt, "major", jsi::Value(major));
  obj.setProperty(rt, "minor", jsi::Value(minor));
  obj.setProperty(rt, "patch", jsi::Value(patch));
  return obj;
}

std::vector<std::string> toStringList(const ExpoValue* value) {
  std::vector<std::string> result;
  if (value == nullptr || !value->isArray()) {
    return result;
  }
  const auto& arr = std::get<ExpoValue::Array>(value->data);
  result.reserve(arr.size());
  for (const auto& item : arr) {
    if (item.isString()) {
      result.push_back(std::get<std::string>(item.data));
    }
  }
  return result;
}

std::vector<ExpoPropertyDescriptor> toPropertyList(const ExpoValue* value) {
  std::vector<ExpoPropertyDescriptor> result;
  if (value == nullptr || !value->isArray()) {
    return result;
  }
  for (const auto& item : std::get<ExpoValue::Array>(value->data)) {
    const auto* nameVal = item.findField("name");
    if (nameVal == nullptr || !nameVal->isString()) {
      continue;
    }
    ExpoPropertyDescriptor prop;
    prop.name = std::get<std::string>(nameVal->data);
    const auto* getterVal = item.findField("hasGetter");
    const auto* setterVal = item.findField("hasSetter");
    prop.hasGetter = getterVal != nullptr && std::holds_alternative<bool>(getterVal->data)
        ? std::get<bool>(getterVal->data)
        : true;
    prop.hasSetter = setterVal != nullptr && std::holds_alternative<bool>(setterVal->data)
        ? std::get<bool>(setterVal->data)
        : false;
    result.push_back(std::move(prop));
  }
  return result;
}

std::vector<ExpoClassDescriptor> toClassList(const ExpoValue* value) {
  std::vector<ExpoClassDescriptor> result;
  if (value == nullptr || !value->isArray()) {
    return result;
  }
  for (const auto& item : std::get<ExpoValue::Array>(value->data)) {
    const auto* nameVal = item.findField("name");
    if (nameVal == nullptr || !nameVal->isString()) {
      continue;
    }
    ExpoClassDescriptor cls;
    cls.name = std::get<std::string>(nameVal->data);
    const auto* refVal = item.findField("isSharedRef");
    cls.isSharedRef = refVal != nullptr && std::holds_alternative<bool>(refVal->data)
        ? std::get<bool>(refVal->data)
        : false;
    const auto* ctorVal = item.findField("hasConstructor");
    cls.hasConstructor = ctorVal != nullptr && std::holds_alternative<bool>(ctorVal->data)
        ? std::get<bool>(ctorVal->data)
        : false;
    const auto* constVal = item.findField("constants");
    cls.constants = constVal != nullptr ? *constVal : ExpoValue{ExpoValue::Object{}};
    cls.properties = toPropertyList(item.findField("properties"));
    cls.methods = toStringList(item.findField("methods"));
    cls.syncMethods = toStringList(item.findField("syncMethods"));
    cls.staticMethods = toStringList(item.findField("staticMethods"));
    cls.staticSyncMethods = toStringList(item.findField("staticSyncMethods"));
    cls.events = toStringList(item.findField("events"));
    result.push_back(std::move(cls));
  }
  return result;
}

jsi::Function buildNativeClass(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx,
    const std::string& moduleName,
    const ExpoClassDescriptor& cls) {
  std::string className = cls.name;
  expo::common::ClassConstructor jsConstructor =
      [state, rtCtx, moduleName, className, hasCtor = cls.hasConstructor](
          jsi::Runtime& callRt,
          const jsi::Value& thisValue,
          const jsi::Value* args,
          size_t count) -> jsi::Value {
    if (!hasCtor) {
      return jsi::Value(callRt, thisValue);
    }
    if (!state || state->destroyed.load() || !state->taskExecutor || !rtCtx) {
      throw jsi::JSError(
          callRt, makeJSIError(callRt, "ERR_MODULE_DESTROYED", "Expo native runtime destroyed"));
    }
    ExpoValue argsPayload{convertArgs(callRt, args, count)};
    std::optional<ExpoSharedObjectRef> createdRef;
    std::optional<ExpoNativeError> error;
    runOnArkTSThreadSync(
        state,
        [state, &moduleName, &className, &argsPayload, &createdRef, &error]() {
          if (state->destroyed.load() || !state->arkTSRegistryRef) {
            error = ExpoNativeError{"ERR_MODULE_DESTROYED", "Expo native runtime destroyed"};
            return;
          }
          NapiHandleScope scope(state->env);
          try {
            ExpoNapiBridgeHooks hooks = makeNapiHooks(state, moduleName, className);
            napi_value argv[3] = {nullptr, nullptr, nullptr};
            napi_create_string_utf8(state->env, moduleName.data(), moduleName.size(), &argv[0]);
            napi_create_string_utf8(state->env, className.data(), className.size(), &argv[1]);
            argv[2] = expoValueToNapi(state->env, argsPayload, &hooks);
            napi_value meta = callArkTSMethodRaw(
                state->env, state->arkTSRegistryRef, "constructClassDirect", 3, argv, error);
            if (!error && meta != nullptr) {
              napi_valuetype type = napi_undefined;
              if (napi_typeof(state->env, meta, &type) == napi_ok && type == napi_object) {
                createdRef = parseSharedObjectMetadata(state->env, meta);
              }
            }
          } catch (const ExpoNativeException& e) {
            error = ExpoNativeError{e.code, e.what()};
          } catch (const std::exception& e) {
            error = ExpoNativeError{"ERR_HARMONY_MODULE", e.what()};
          }
        });
    if (error) {
      throw jsi::JSError(callRt, makeJSIError(callRt, error->code, error->message));
    }
    if (createdRef && createdRef->objectId > 0 && thisValue.isObject()) {
      jsi::Object thisObj = thisValue.asObject(callRt);
      bindSharedObjectInstance(callRt, state, rtCtx, thisObj, *createdRef, !rtCtx->isWorkletRuntime);
    }
    return jsi::Value(callRt, thisValue);
  };

  jsi::Function klass = cls.isSharedRef
      ? expo::SharedRef::createClass(rt, className.c_str(), std::move(jsConstructor))
      : expo::SharedObject::createClass(rt, className.c_str(), std::move(jsConstructor));

  for (const auto& methodName : cls.staticSyncMethods) {
    auto propId = jsi::PropNameID::forUtf8(rt, methodName);
    klass.setProperty(
        rt,
        propId,
        jsi::Function::createFromHostFunction(
            rt,
            propId,
            0,
            [state, rtCtx, moduleName, className, methodName](
                jsi::Runtime& callRt,
                const jsi::Value& /*thisVal*/,
                const jsi::Value* callArgs,
                size_t callCount) -> jsi::Value {
              ExpoValue argsPayload{convertArgs(callRt, callArgs, callCount)};
              return runSyncBridgeCall(
                  callRt,
                  state,
                  rtCtx,
                  moduleName,
                  className,
                  [state, &moduleName, &className, &methodName, &argsPayload](
                      napi_env env,
                      const ExpoNapiBridgeHooks& hooks,
                      std::optional<ExpoNativeError>& error) -> napi_value {
                    napi_value argv[4] = {nullptr, nullptr, nullptr, nullptr};
                    napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
                    napi_create_string_utf8(env, className.data(), className.size(), &argv[1]);
                    napi_create_string_utf8(env, methodName.data(), methodName.size(), &argv[2]);
                    argv[3] = expoValueToNapi(env, argsPayload, &hooks);
                    return callArkTSMethodRaw(
                        env, state->arkTSRegistryRef, "callClassStaticSyncDirect", 4, argv, error);
                  });
            }));
  }

  for (const auto& methodName : cls.staticMethods) {
    auto propId = jsi::PropNameID::forUtf8(rt, methodName);
    klass.setProperty(
        rt,
        propId,
        jsi::Function::createFromHostFunction(
            rt,
            propId,
            0,
            [state, rtCtx, moduleName, className, methodName](
                jsi::Runtime& callRt,
                const jsi::Value& /*thisVal*/,
                const jsi::Value* callArgs,
                size_t callCount) -> jsi::Value {
              auto argsPayload = std::make_shared<ExpoValue>(
                  ExpoValue{convertArgs(callRt, callArgs, callCount)});
              return runAsyncBridgeCall(
                  callRt,
                  state,
                  rtCtx,
                  moduleName,
                  className,
                  [state, moduleName, className, methodName, argsPayload](
                      napi_env env,
                      const ExpoNapiBridgeHooks& hooks,
                      std::optional<ExpoNativeError>& error) -> napi_value {
                    napi_value argv[4] = {nullptr, nullptr, nullptr, nullptr};
                    napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
                    napi_create_string_utf8(env, className.data(), className.size(), &argv[1]);
                    napi_create_string_utf8(env, methodName.data(), methodName.size(), &argv[2]);
                    argv[3] = expoValueToNapi(env, *argsPayload, &hooks);
                    return callArkTSMethodRaw(
                        env, state->arkTSRegistryRef, "callClassStaticAsyncDirect", 4, argv, error);
                  });
            }));
  }

  jsi::Object prototype = klass.getPropertyAsObject(rt, "prototype");
  defineToStringTag(rt, prototype, className);
  ExpoJSIBridgeHooks jsiHooks = makeJSIHooks(state, rtCtx);

  if (cls.constants.isObject()) {
    for (const auto& entry : std::get<ExpoValue::Object>(cls.constants.data)) {
      prototype.setProperty(rt, entry.first.c_str(), expoValueToJSI(rt, entry.second, &jsiHooks));
    }
  }

  for (const auto& prop : cls.properties) {
    std::string propName = prop.name;
    defineManagedProperty(
        rt,
        prototype,
        propName,
        [state, rtCtx, moduleName, className, propName](jsi::Runtime& callRt, const jsi::Value& thisVal) {
          long objectId = extractSharedObjectId(callRt, thisVal);
          if (objectId <= 0 || isObjectReleased(state, objectId)) {
            throw jsi::JSError(
                callRt,
                makeJSIError(
                    callRt,
                    "ERR_SHARED_OBJECT_RELEASED",
                    "Unable to find the native shared object associated with given JavaScript object"));
          }
          return runSyncBridgeCall(
              callRt,
              state,
              rtCtx,
              moduleName,
              className,
              [state, &moduleName, &className, &propName, objectId](
                  napi_env env,
                  const ExpoNapiBridgeHooks& /*hooks*/,
                  std::optional<ExpoNativeError>& error) -> napi_value {
                napi_value argv[4] = {nullptr, nullptr, nullptr, nullptr};
                napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
                napi_create_string_utf8(env, className.data(), className.size(), &argv[1]);
                napi_create_string_utf8(env, propName.data(), propName.size(), &argv[2]);
                napi_create_double(env, static_cast<double>(objectId), &argv[3]);
                return callArkTSMethodRaw(
                    env, state->arkTSRegistryRef, "getClassPropertyDirect", 4, argv, error);
              });
        },
        [state, rtCtx, moduleName, className, propName](
            jsi::Runtime& callRt, const jsi::Value& thisVal, const jsi::Value& value) {
          long objectId = extractSharedObjectId(callRt, thisVal);
          if (objectId <= 0 || isObjectReleased(state, objectId)) {
            throw jsi::JSError(
                callRt,
                makeJSIError(
                    callRt,
                    "ERR_SHARED_OBJECT_RELEASED",
                    "Unable to find the native shared object associated with given JavaScript object"));
          }
          ExpoValue::Array wrapped;
          wrapped.push_back(jsiToExpoValue(callRt, value));
          ExpoValue argsPayload{std::move(wrapped)};
          (void)runSyncBridgeCall(
              callRt,
              state,
              rtCtx,
              moduleName,
              className,
              [state, &moduleName, &className, &propName, objectId, &argsPayload](
                  napi_env env,
                  const ExpoNapiBridgeHooks& hooks,
                  std::optional<ExpoNativeError>& error) -> napi_value {
                napi_value argv[5] = {nullptr, nullptr, nullptr, nullptr, nullptr};
                napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
                napi_create_string_utf8(env, className.data(), className.size(), &argv[1]);
                napi_create_string_utf8(env, propName.data(), propName.size(), &argv[2]);
                napi_create_double(env, static_cast<double>(objectId), &argv[3]);
                argv[4] = expoValueToNapi(env, argsPayload, &hooks);
                return callArkTSMethodRaw(
                    env, state->arkTSRegistryRef, "setClassPropertyDirect", 5, argv, error);
              });
        },
        prop.hasSetter);
  }

  for (const auto& methodName : cls.syncMethods) {
    auto propId = jsi::PropNameID::forUtf8(rt, methodName);
    prototype.setProperty(
        rt,
        propId,
        jsi::Function::createFromHostFunction(
            rt,
            propId,
            0,
            [state, rtCtx, moduleName, className, methodName](
                jsi::Runtime& callRt,
                const jsi::Value& thisVal,
                const jsi::Value* callArgs,
                size_t callCount) -> jsi::Value {
              long objectId = extractSharedObjectId(callRt, thisVal);
              if (objectId <= 0 || isObjectReleased(state, objectId)) {
                throw jsi::JSError(
                    callRt,
                    makeJSIError(
                        callRt,
                        "ERR_SHARED_OBJECT_RELEASED",
                        "Unable to find the native shared object associated with given JavaScript object"));
              }
              ExpoValue argsPayload{convertArgs(callRt, callArgs, callCount)};
              return runSyncBridgeCall(
                  callRt,
                  state,
                  rtCtx,
                  moduleName,
                  className,
                  [state, &moduleName, &className, &methodName, objectId, &argsPayload](
                      napi_env env,
                      const ExpoNapiBridgeHooks& hooks,
                      std::optional<ExpoNativeError>& error) -> napi_value {
                    napi_value argv[5] = {nullptr, nullptr, nullptr, nullptr, nullptr};
                    napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
                    napi_create_string_utf8(env, className.data(), className.size(), &argv[1]);
                    napi_create_string_utf8(env, methodName.data(), methodName.size(), &argv[2]);
                    napi_create_double(env, static_cast<double>(objectId), &argv[3]);
                    argv[4] = expoValueToNapi(env, argsPayload, &hooks);
                    return callArkTSMethodRaw(
                        env, state->arkTSRegistryRef, "callClassSyncDirect", 5, argv, error);
                  });
            }));
  }

  for (const auto& methodName : cls.methods) {
    auto propId = jsi::PropNameID::forUtf8(rt, methodName);
    prototype.setProperty(
        rt,
        propId,
        jsi::Function::createFromHostFunction(
            rt,
            propId,
            0,
            [state, rtCtx, moduleName, className, methodName](
                jsi::Runtime& callRt,
                const jsi::Value& thisVal,
                const jsi::Value* callArgs,
                size_t callCount) -> jsi::Value {
              long objectId = extractSharedObjectId(callRt, thisVal);
              if (objectId <= 0 || isObjectReleased(state, objectId)) {
                return makeRejectedPromise(
                    callRt,
                    "ERR_SHARED_OBJECT_RELEASED",
                    "Unable to find the native shared object associated with given JavaScript object");
              }
              auto argsPayload = std::make_shared<ExpoValue>(
                  ExpoValue{convertArgs(callRt, callArgs, callCount)});
              return runAsyncBridgeCall(
                  callRt,
                  state,
                  rtCtx,
                  moduleName,
                  className,
                  [state, moduleName, className, methodName, objectId, argsPayload](
                      napi_env env,
                      const ExpoNapiBridgeHooks& hooks,
                      std::optional<ExpoNativeError>& error) -> napi_value {
                    napi_value argv[5] = {nullptr, nullptr, nullptr, nullptr, nullptr};
                    napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
                    napi_create_string_utf8(env, className.data(), className.size(), &argv[1]);
                    napi_create_string_utf8(env, methodName.data(), methodName.size(), &argv[2]);
                    napi_create_double(env, static_cast<double>(objectId), &argv[3]);
                    argv[4] = expoValueToNapi(env, *argsPayload, &hooks);
                    return callArkTSMethodRaw(
                        env, state->arkTSRegistryRef, "callClassAsyncDirect", 5, argv, error);
                  });
            }));
  }

  auto startProp = jsi::PropNameID::forAscii(rt, "__expo_onStartListeningToEvent");
  prototype.setProperty(
      rt,
      startProp,
      jsi::Function::createFromHostFunction(
          rt,
          startProp,
          1,
          [state](
              jsi::Runtime& callRt,
              const jsi::Value& thisVal,
              const jsi::Value* callArgs,
              size_t callCount) -> jsi::Value {
            long objectId = extractSharedObjectId(callRt, thisVal);
            if (objectId > 0 && callCount >= 1 && callArgs[0].isString()) {
              observeSharedObjectEventSync(
                  state, objectId, callArgs[0].getString(callRt).utf8(callRt), true);
            }
            return jsi::Value::undefined();
          }));

  auto stopProp = jsi::PropNameID::forAscii(rt, "__expo_onStopListeningToEvent");
  prototype.setProperty(
      rt,
      stopProp,
      jsi::Function::createFromHostFunction(
          rt,
          stopProp,
          1,
          [state](
              jsi::Runtime& callRt,
              const jsi::Value& thisVal,
              const jsi::Value* callArgs,
              size_t callCount) -> jsi::Value {
            long objectId = extractSharedObjectId(callRt, thisVal);
            if (objectId > 0 && callCount >= 1 && callArgs[0].isString()) {
              observeSharedObjectEventSync(
                  state, objectId, callArgs[0].getString(callRt).utf8(callRt), false);
            }
            return jsi::Value::undefined();
          }));

  return klass;
}

class ExpoModulesHostObject final : public jsi::HostObject {
 public:
  ExpoModulesHostObject(
      std::shared_ptr<ExpoRuntimeState> state,
      std::shared_ptr<ExpoJSRuntimeContext> rtCtx)
      : m_state(std::move(state)), m_rtCtx(std::move(rtCtx)) {}

  ~ExpoModulesHostObject() override {
    m_modulesCache.clear();
  }

  jsi::Value get(jsi::Runtime& rt, const jsi::PropNameID& name) override {
    if (!m_state || !m_rtCtx || m_state->destroyed.load()) {
      return jsi::Value::undefined();
    }
    std::string moduleName = name.utf8(rt);
    auto cached = m_modulesCache.find(moduleName);
    if (cached != m_modulesCache.end() && cached->second) {
      return jsi::Value(rt, *cached->second);
    }
    auto descIt = m_state->descriptors.find(moduleName);
    if (descIt == m_state->descriptors.end()) {
      return jsi::Value::undefined();
    }

    auto state = m_state;
    auto rtCtx = m_rtCtx;
    auto lazy = std::make_shared<expo::LazyObject>(
        [state, rtCtx, moduleName](jsi::Runtime& innerRt) -> std::shared_ptr<jsi::Object> {
          if (!state || !rtCtx || state->destroyed.load()) {
            return nullptr;
          }
          auto it = state->descriptors.find(moduleName);
          if (it == state->descriptors.end()) {
            return nullptr;
          }
          const ExpoModuleDescriptor& desc = it->second;
          auto modObj = std::make_shared<jsi::Object>(expo::NativeModule::createInstance(innerRt));
          std::unordered_set<std::string> definedKeys;

          auto claimKey = [&](const std::string& key) {
            if (definedKeys.count(key) > 0 || modObj->hasProperty(innerRt, key.c_str())) {
              throw jsi::JSError(innerRt, "Duplicate Expo export: " + moduleName + "." + key);
            }
            definedKeys.insert(key);
          };

          modObj->setProperty(
              innerRt, "__expo_module_name__", jsi::String::createFromUtf8(innerRt, moduleName));

          ExpoJSIBridgeHooks jsiHooks = makeJSIHooks(state, rtCtx);
          if (desc.constants.isObject()) {
            const auto& fields = std::get<ExpoValue::Object>(desc.constants.data);
            for (const auto& entry : fields) {
              claimKey(entry.first);
              modObj->setProperty(
                  innerRt, entry.first.c_str(), expoValueToJSI(innerRt, entry.second, &jsiHooks));
            }
          }

          for (const auto& prop : desc.properties) {
            claimKey(prop.name);
            std::string propName = prop.name;
            defineManagedProperty(
                innerRt,
                *modObj,
                propName,
                [state, rtCtx, moduleName, propName](jsi::Runtime& callRt, const jsi::Value&) {
                  return runSyncBridgeCall(
                      callRt,
                      state,
                      rtCtx,
                      moduleName,
                      "",
                      [state, &moduleName, &propName](
                          napi_env env,
                          const ExpoNapiBridgeHooks& /*hooks*/,
                          std::optional<ExpoNativeError>& error) -> napi_value {
                        napi_value argv[2] = {nullptr, nullptr};
                        napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
                        napi_create_string_utf8(env, propName.data(), propName.size(), &argv[1]);
                        return callArkTSMethodRaw(
                            env, state->arkTSRegistryRef, "getModulePropertyDirect", 2, argv, error);
                      });
                },
                [state, rtCtx, moduleName, propName](
                    jsi::Runtime& callRt, const jsi::Value&, const jsi::Value& value) {
                  ExpoValue::Array wrapped;
                  wrapped.push_back(jsiToExpoValue(callRt, value));
                  ExpoValue argsPayload{std::move(wrapped)};
                  (void)runSyncBridgeCall(
                      callRt,
                      state,
                      rtCtx,
                      moduleName,
                      "",
                      [state, &moduleName, &propName, &argsPayload](
                          napi_env env,
                          const ExpoNapiBridgeHooks& hooks,
                          std::optional<ExpoNativeError>& error) -> napi_value {
                        napi_value argv[3] = {nullptr, nullptr, nullptr};
                        napi_create_string_utf8(env, moduleName.data(), moduleName.size(), &argv[0]);
                        napi_create_string_utf8(env, propName.data(), propName.size(), &argv[1]);
                        argv[2] = expoValueToNapi(env, argsPayload, &hooks);
                        return callArkTSMethodRaw(
                            env, state->arkTSRegistryRef, "setModulePropertyDirect", 3, argv, error);
                      });
                },
                prop.hasSetter);
          }

          for (const auto& methodName : desc.methods) {
            claimKey(methodName);
            auto propId = jsi::PropNameID::forUtf8(innerRt, methodName);
            jsi::Function fn = jsi::Function::createFromHostFunction(
                innerRt,
                propId,
                0,
                [state, rtCtx, moduleName, methodName](
                    jsi::Runtime& callRt,
                    const jsi::Value& /*thisVal*/,
                    const jsi::Value* callArgs,
                    size_t callCount) -> jsi::Value {
                  return invokeModuleAsync(
                      callRt, state, rtCtx, moduleName, methodName, convertArgs(callRt, callArgs, callCount));
                });
            modObj->setProperty(innerRt, propId, std::move(fn));
          }

          for (const auto& methodName : desc.syncMethods) {
            claimKey(methodName);
            auto propId = jsi::PropNameID::forUtf8(innerRt, methodName);
            jsi::Function fn = jsi::Function::createFromHostFunction(
                innerRt,
                propId,
                0,
                [state, rtCtx, moduleName, methodName](
                    jsi::Runtime& callRt,
                    const jsi::Value& /*thisVal*/,
                    const jsi::Value* callArgs,
                    size_t callCount) -> jsi::Value {
                  return invokeModuleSync(callRt, state, rtCtx, moduleName, methodName, callArgs, callCount);
                });
            modObj->setProperty(innerRt, propId, std::move(fn));
          }

          for (const auto& cls : desc.classes) {
            claimKey(cls.name);
            auto klassPtr = std::make_shared<jsi::Function>(
                buildNativeClass(innerRt, state, rtCtx, moduleName, cls));
            modObj->setProperty(innerRt, cls.name.c_str(), jsi::Value(innerRt, *klassPtr));
            std::shared_ptr<jsi::Function> replaced;
            {
              std::lock_guard<std::mutex> lock(rtCtx->jsiMutex);
              if (!rtCtx->jsiReleased.load()) {
                auto& slot = rtCtx->classConstructors[moduleName + "." + cls.name];
                replaced = std::move(slot);
                slot = std::move(klassPtr);
              }
            }
          }

          if (!modObj->hasProperty(innerRt, "ViewPrototypes")) {
            jsi::Object viewPrototypes(innerRt);
            std::string prefix = moduleName + "_";
            bool hasAnyViewPrototype = false;
            for (const auto& entry : state->viewConfigs) {
              if (entry.first != moduleName &&
                  entry.first.rfind(prefix, 0) != 0) {
                continue;
              }
              const auto commands = toStringList(entry.second.findField("commands"));
              if (commands.empty()) {
                continue;
              }
              jsi::Object protoObj(innerRt);
              for (const auto& command : commands) {
                auto propId = jsi::PropNameID::forUtf8(innerRt, command);
                protoObj.setProperty(
                    innerRt,
                    propId,
                    jsi::Function::createFromHostFunction(
                        innerRt,
                        propId,
                        0,
                        [state, rtCtx, moduleName, command](
                            jsi::Runtime& callRt,
                            const jsi::Value& thisVal,
                            const jsi::Value* callArgs,
                            size_t callCount) -> jsi::Value {
                          if (!thisVal.isObject()) {
                            throw jsi::JSError(callRt, "Missing native view ref");
                          }
                          jsi::Value viewIdVal =
                              thisVal.getObject(callRt).getProperty(callRt, "__expo_view_id__");
                          if (!viewIdVal.isString()) {
                            throw jsi::JSError(callRt, "Missing __expo_view_id__ on native view ref");
                          }
                          ExpoValue::Array params;
                          params.reserve(callCount + 2);
                          params.push_back(ExpoValue::string(viewIdVal.getString(callRt).utf8(callRt)));
                          params.push_back(ExpoValue::string(command));
                          for (size_t i = 0; i < callCount; i++) {
                            params.push_back(jsiToExpoValue(callRt, callArgs[i]));
                          }
                          return invokeModuleAsync(
                              callRt, state, rtCtx, moduleName, "__view", std::move(params));
                        }));
              }
              viewPrototypes.setProperty(innerRt, entry.first.c_str(), std::move(protoObj));
              hasAnyViewPrototype = true;
            }
            if (hasAnyViewPrototype) {
              modObj->setProperty(innerRt, "ViewPrototypes", std::move(viewPrototypes));
            }
          }

          auto startProp = jsi::PropNameID::forAscii(innerRt, "__expo_onStartListeningToEvent");
          modObj->setProperty(
              innerRt,
              startProp,
              jsi::Function::createFromHostFunction(
                  innerRt,
                  startProp,
                  1,
                  [state, moduleName](
                      jsi::Runtime& callRt,
                      const jsi::Value& /*thisVal*/,
                      const jsi::Value* callArgs,
                      size_t callCount) -> jsi::Value {
                    if (callCount >= 1 && callArgs[0].isString()) {
                      observeEventSync(state, moduleName, callArgs[0].getString(callRt).utf8(callRt), true);
                    }
                    return jsi::Value::undefined();
                  }));

          auto stopProp = jsi::PropNameID::forAscii(innerRt, "__expo_onStopListeningToEvent");
          modObj->setProperty(
              innerRt,
              stopProp,
              jsi::Function::createFromHostFunction(
                  innerRt,
                  stopProp,
                  1,
                  [state, moduleName](
                      jsi::Runtime& callRt,
                      const jsi::Value& /*thisVal*/,
                      const jsi::Value* callArgs,
                      size_t callCount) -> jsi::Value {
                    if (callCount >= 1 && callArgs[0].isString()) {
                      observeEventSync(state, moduleName, callArgs[0].getString(callRt).utf8(callRt), false);
                    }
                    return jsi::Value::undefined();
                  }));

          std::shared_ptr<jsi::Object> replacedMod;
          {
            std::lock_guard<std::mutex> lock(rtCtx->jsiMutex);
            if (!rtCtx->jsiReleased.load()) {
              auto& slot = rtCtx->moduleInstances[moduleName];
              replacedMod = std::move(slot);
              slot = modObj;
            }
          }
          return modObj;
        });

    auto hostObj = std::make_unique<jsi::Object>(jsi::Object::createFromHostObject(rt, lazy));
    jsi::Value ret(rt, *hostObj);
    m_modulesCache[moduleName] = std::move(hostObj);
    return ret;
  }

  void set(jsi::Runtime& rt, const jsi::PropNameID& name, const jsi::Value& /*value*/) override {
    throw jsi::JSError(
        rt,
        "RuntimeError: Cannot override the host object for expo module '" + name.utf8(rt) + "'");
  }

  std::vector<jsi::PropNameID> getPropertyNames(jsi::Runtime& rt) override {
    std::vector<jsi::PropNameID> result;
    if (!m_state) {
      return result;
    }
    result.reserve(m_state->descriptorList.size());
    for (const auto& desc : m_state->descriptorList) {
      result.push_back(jsi::PropNameID::forUtf8(rt, desc.name));
    }
    return result;
  }

 private:
  std::shared_ptr<ExpoRuntimeState> m_state;
  std::shared_ptr<ExpoJSRuntimeContext> m_rtCtx;
  std::unordered_map<std::string, std::unique_ptr<jsi::Object>> m_modulesCache;
};

struct ExpoRuntimeLifecycleGuard final : public facebook::react::LongLivedObject {
  std::weak_ptr<ExpoJSRuntimeContext> weakRtCtx;

  ExpoRuntimeLifecycleGuard(
      jsi::Runtime& rt,
      std::weak_ptr<ExpoJSRuntimeContext> ctx)
      : LongLivedObject(rt), weakRtCtx(std::move(ctx)) {}

  ~ExpoRuntimeLifecycleGuard() override {
    if (auto rtCtx = weakRtCtx.lock()) {
      rtCtx->clearJSIHandles();
    }
  }
};

class ExpoRuntimeTeardownHostObject final : public jsi::HostObject {
 public:
  ExpoRuntimeTeardownHostObject(
      jsi::Runtime& rt,
      std::weak_ptr<ExpoJSRuntimeContext> ctx,
      bool clearLongLived)
      : m_runtime(rt), m_weakRtCtx(std::move(ctx)), m_clearLongLived(clearLongLived) {}

  ~ExpoRuntimeTeardownHostObject() override {
    if (auto rtCtx = m_weakRtCtx.lock()) {
      rtCtx->clearJSIHandles();
    }
    if (m_clearLongLived) {
      facebook::react::LongLivedObjectCollection::get(m_runtime).clear();
    }
  }

 private:
  jsi::Runtime& m_runtime;
  std::weak_ptr<ExpoJSRuntimeContext> m_weakRtCtx;
  bool m_clearLongLived;
};

void installRuntimeLifecycleGuards(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx) {
  // 1. Register in React Native's LongLivedObjectCollection so TurboModuleBinding teardown
  //    releases all cached JSI handles on the JS thread before HermesRuntime exits.
  auto longLivedGuard = std::make_shared<ExpoRuntimeLifecycleGuard>(rt, rtCtx);
  facebook::react::LongLivedObjectCollection::get(rt).add(std::move(longLivedGuard));

  // 2. Attach a non-configurable hidden HostObject on global so both RN Hermes runtimes
  //    and Worklets UI runtimes (which do not host TurboModuleBinding) always clear all
  //    cached JSI handles during Heap::finalizeAll() while the Runtime is still alive.
  auto teardownHost = std::make_shared<ExpoRuntimeTeardownHostObject>(
      rt, rtCtx, rtCtx->isWorkletRuntime);
  jsi::Object globalObj = rt.global();
  jsi::Object guardDesc(rt);
  guardDesc.setProperty(rt, "value", jsi::Object::createFromHostObject(rt, std::move(teardownHost)));
  guardDesc.setProperty(rt, "enumerable", jsi::Value(false));
  guardDesc.setProperty(rt, "configurable", jsi::Value(false));
  guardDesc.setProperty(rt, "writable", jsi::Value(false));
  expo::common::defineProperty(rt, &globalObj, "__expo_runtime_guard__", std::move(guardDesc));
}

jsi::Object installCoreOnRuntime(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const std::shared_ptr<ExpoJSRuntimeContext>& rtCtx) {
  installRuntimeLifecycleGuards(rt, rtCtx);

  jsi::Object expoObj(rt);
  rt.global().setProperty(rt, "expo", expoObj);

  expo::EventEmitter::installClass(rt);
  expo::SharedObject::installBaseClass(rt, makeSharedObjectReleaser(state));
  expo::SharedRef::installBaseClass(rt);
  expo::NativeModule::installClass(rt);

  jsi::Function sharedObjectClass = expo::SharedObject::getBaseClass(rt);
  jsi::Object sharedObjectProto = sharedObjectClass.getPropertyAsObject(rt, "prototype");
  defineToStringTag(rt, sharedObjectProto, "SharedObject");
  jsi::Object sharedRefProto = expo::SharedRef::getBaseClass(rt).getPropertyAsObject(rt, "prototype");
  defineToStringTag(rt, sharedRefProto, "SharedRef");
  auto resolveProp = jsi::PropNameID::forAscii(rt, "__resolveInWorklet");
  sharedObjectClass.setProperty(
      rt,
      resolveProp,
      jsi::Function::createFromHostFunction(
          rt,
          resolveProp,
          1,
          [state, rtCtx](
              jsi::Runtime& callRt,
              const jsi::Value& /*thisVal*/,
              const jsi::Value* args,
              size_t count) -> jsi::Value {
            if (!state || count < 1 || !args[0].isNumber()) {
              throw jsi::JSError(callRt, "Expected numeric shared object id");
            }
            return resolveSharedObjectInWorklet(
                callRt, state, rtCtx, static_cast<long>(args[0].getNumber()));
          }));

  auto modulesHost = std::make_shared<ExpoModulesHostObject>(state, rtCtx);
  expoObj.setProperty(rt, "modules", jsi::Object::createFromHostObject(rt, modulesHost));
  expoObj.setProperty(rt, "cacheDir", jsi::String::createFromUtf8(rt, state->cacheDir));
  expoObj.setProperty(rt, "documentsDir", jsi::String::createFromUtf8(rt, state->documentsDir));
  expoObj.setProperty(rt, "expoModulesCoreVersion", makeCoreVersionObject(rt, state->coreVersion));

  auto uuidProp = jsi::PropNameID::forAscii(rt, "uuidv4");
  expoObj.setProperty(
      rt,
      uuidProp,
      jsi::Function::createFromHostFunction(
          rt,
          uuidProp,
          0,
          [](jsi::Runtime& callRt,
             const jsi::Value& /*thisVal*/,
             const jsi::Value* /*callArgs*/,
             size_t /*callCount*/) -> jsi::Value {
            return jsi::String::createFromUtf8(callRt, generateUuidV4());
          }));

  auto viewCfgProp = jsi::PropNameID::forAscii(rt, "getViewConfig");
  expoObj.setProperty(
      rt,
      viewCfgProp,
      jsi::Function::createFromHostFunction(
          rt,
          viewCfgProp,
          2,
          [state](
              jsi::Runtime& callRt,
              const jsi::Value& /*thisVal*/,
              const jsi::Value* callArgs,
              size_t callCount) -> jsi::Value {
            if (!state || callCount < 1 || !callArgs[0].isString()) {
              return jsi::Value::null();
            }
            std::string key = callArgs[0].getString(callRt).utf8(callRt);
            if (callCount >= 2 && callArgs[1].isString()) {
              std::string viewName = callArgs[1].getString(callRt).utf8(callRt);
              if (!viewName.empty()) {
                key += "_" + viewName;
              }
            }
            auto it = state->viewConfigs.find(key);
            if (it == state->viewConfigs.end()) {
              return jsi::Value::null();
            }
            return expoValueToJSI(callRt, it->second);
          }));

  return expoObj;
}

jsi::Value installOnUIRuntimeImpl(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const jsi::Value* args,
    size_t count) {
  if (!state || state->destroyed.load()) {
    throw jsi::JSError(rt, "Expo native runtime destroyed");
  }
  if (count < 1 || !args[0].isObject()) {
    throw jsi::JSError(rt, "Expected a UI runtime holder");
  }

  std::lock_guard<std::mutex> lock(state->uiInstallMutex);
  if (state->uiRuntimeInstalled) {
    return jsi::Value::undefined();
  }

#ifdef EXPO_WITH_WORKLETS
  std::shared_ptr<worklets::WorkletRuntime> uiWorkletRuntime;
  jsi::Object holderObj = args[0].getObject(rt);
  if (holderObj.isHostObject<worklets::WorkletRuntime>(rt)) {
    uiWorkletRuntime = holderObj.getHostObject<worklets::WorkletRuntime>(rt);
  }
  if (!uiWorkletRuntime) {
    auto instance = state->rnInstance.lock();
    if (instance) {
      auto workletsModule = instance->getTurboModule<worklets::WorkletsModule>("WorkletsModule");
      if (workletsModule) {
        auto proxy = workletsModule->getWorkletsModuleProxy();
        if (proxy) {
          uiWorkletRuntime = proxy->getUIWorkletRuntime();
        }
      }
    }
  }
  if (!uiWorkletRuntime) {
    throw jsi::JSError(
        rt,
        "Couldn't resolve the worklets UI runtime from the provided holder. "
        "Make sure react-native-worklets is installed and initialized.");
  }

  auto uiCtx = std::make_shared<ExpoJSRuntimeContext>();
  uiCtx->isWorkletRuntime = true;
  uiCtx->jsInvoker = std::make_shared<WorkletCallInvoker>(uiWorkletRuntime);

  uiWorkletRuntime->runSync([state, uiCtx](jsi::Runtime& uiRt) {
    uiCtx->runtime = &uiRt;
    try {
      (void)installCoreOnRuntime(uiRt, state, uiCtx);
    } catch (...) {
      uiRt.global().deleteProperty(uiRt, "expo");
      uiCtx->clearJSIHandles();
      throw;
    }
  });

  state->uiContext = uiCtx;
  state->uiRuntimeInstalled = true;
  return jsi::Value::undefined();
#else
  throw jsi::JSError(
      rt,
      "Install react-native-worklets and its RNOH package to use installOnUIRuntime");
#endif
}

} // namespace

void ExpoJSRuntimeContext::clearJSIHandles() {
  std::unordered_map<std::string, std::shared_ptr<jsi::Object>> mods;
  std::unordered_map<long, std::shared_ptr<jsi::WeakObject>> objs;
  std::unordered_map<std::string, std::shared_ptr<jsi::Function>> ctors;
  {
    std::lock_guard<std::mutex> lock(jsiMutex);
    jsiReleased.store(true);
    runtime = nullptr;
    mods.swap(moduleInstances);
    objs.swap(sharedObjects);
    ctors.swap(classConstructors);
  }
  mods.clear();
  objs.clear();
  ctors.clear();
}

ExpoRuntimeState::ExpoRuntimeState(
    const rnoh::ArkTSTurboModule::Context& ctx,
    std::shared_ptr<CallbackGuardRegistry> promiseRegistry)
    : env(ctx.env),
      arkTSRegistryRef(ctx.arkTSTurboModuleInstanceRef),
      turboModuleThread(ctx.turboModuleThread),
      taskExecutor(ctx.taskExecutor),
      rnInstance(ctx.instance),
      promiseGuardRegistry(std::move(promiseRegistry)),
      rnContext(std::make_shared<ExpoJSRuntimeContext>()) {
  rnContext->jsInvoker = ctx.jsInvoker;
}

void destroyRuntimeState(const std::shared_ptr<ExpoRuntimeState>& state) {
  if (!state) {
    return;
  }
  state->destroyed.store(true);
  if (state->rnContext && state->rnContext->jsInvoker) {
    std::weak_ptr<ExpoJSRuntimeContext> weakRnCtx(state->rnContext);
    state->rnContext->jsInvoker->invokeAsync([weakRnCtx]() {
      if (auto rnCtx = weakRnCtx.lock()) {
        rnCtx->clearJSIHandles();
      }
    });
  }
  std::shared_ptr<ExpoJSRuntimeContext> uiCtx;
  {
    std::lock_guard<std::mutex> lock(state->uiInstallMutex);
    uiCtx = state->uiContext;
    state->uiContext.reset();
    state->uiRuntimeInstalled = false;
  }
  if (uiCtx && uiCtx->jsInvoker) {
    std::weak_ptr<ExpoJSRuntimeContext> weakUiCtx(uiCtx);
    uiCtx->jsInvoker->invokeAsync([weakUiCtx]() {
      if (auto lockedUi = weakUiCtx.lock()) {
        lockedUi->clearJSIHandles();
      }
    });
  }
  if (state->taskExecutor) {
    state->taskExecutor->runTask(
        state->turboModuleThread,
        [state]() {
          NapiRef ref = std::move(state->arkTSRegistryRef);
          if (!ref) {
            return;
          }
          NapiHandleScope scope(state->env);
          napi_value nullVal = nullptr;
          napi_get_null(state->env, &nullVal);
          std::optional<ExpoNativeError> err;
          callArkTSMethodRaw(state->env, ref, "setEventEmitter", 1, &nullVal, err);
          callArkTSMethodRaw(state->env, ref, "setSharedObjectEventEmitter", 1, &nullVal, err);
        });
  }
}

jsi::Value installModules(
    jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const jsi::Value* /*args*/,
    size_t /*count*/) {
  if (!state || state->destroyed.load() || !state->taskExecutor || !state->rnContext) {
    throw jsi::JSError(rt, "Expo native runtime destroyed");
  }
  if (rt.global().hasProperty(rt, "expo") && rt.global().getProperty(rt, "expo").isObject()) {
    return jsi::Value::undefined();
  }

  state->rnContext->runtime = &rt;

  try {
    ExpoValue descriptorsVal = ExpoValue::undefined();
    ExpoValue directoriesVal = ExpoValue::undefined();
    ExpoValue viewConfigsVal = ExpoValue::undefined();
    ExpoValue versionVal = ExpoValue::undefined();
    std::optional<ExpoNativeError> error;

    runOnArkTSThreadSync(
        state,
        [state, &descriptorsVal, &directoriesVal, &viewConfigsVal, &versionVal, &error]() {
          if (state->destroyed.load() || !state->arkTSRegistryRef) {
            error = ExpoNativeError{"ERR_MODULE_DESTROYED", "Expo native runtime destroyed"};
            return;
          }
          NapiHandleScope scope(state->env);
          try {
            napi_value rawDescriptors = callArkTSMethodRaw(
                state->env, state->arkTSRegistryRef, "describeDirect", 0, nullptr, error);
            if (error) {
              return;
            }
            descriptorsVal = napiToExpoValue(state->env, rawDescriptors);

            napi_value rawDirs = callArkTSMethodRaw(
                state->env, state->arkTSRegistryRef, "directoriesDirect", 0, nullptr, error);
            if (error) {
              return;
            }
            directoriesVal = napiToExpoValue(state->env, rawDirs);

            napi_value rawViews = callArkTSMethodRaw(
                state->env, state->arkTSRegistryRef, "viewConfigsDirect", 0, nullptr, error);
            if (error) {
              return;
            }
            viewConfigsVal = napiToExpoValue(state->env, rawViews);

            napi_value rawVersion = callArkTSMethodRaw(
                state->env, state->arkTSRegistryRef, "coreVersion", 0, nullptr, error);
            if (error) {
              return;
            }
            versionVal = napiToExpoValue(state->env, rawVersion);

            auto* modHolder = new EventEmitterHolder{state};
            napi_value emitterFn = nullptr;
            if (napi_create_function(
                    state->env,
                    "emitModuleEvent",
                    NAPI_AUTO_LENGTH,
                    onNativeModuleEvent,
                    modHolder,
                    &emitterFn) != napi_ok ||
                emitterFn == nullptr) {
              delete modHolder;
              clearPendingNapiException(state->env);
              throw std::runtime_error("Failed to create Expo event emitter callback");
            }
            if (napi_add_finalizer(
                    state->env,
                    emitterFn,
                    modHolder,
                    [](napi_env /*env*/, void* data, void* /*hint*/) {
                      delete static_cast<EventEmitterHolder*>(data);
                    },
                    nullptr,
                    nullptr) != napi_ok) {
              clearPendingNapiException(state->env);
            }
            callArkTSMethodRaw(
                state->env, state->arkTSRegistryRef, "setEventEmitter", 1, &emitterFn, error);
            if (error) {
              return;
            }

            auto* soHolder = new EventEmitterHolder{state};
            napi_value soEmitterFn = nullptr;
            if (napi_create_function(
                    state->env,
                    "emitSharedObjectEvent",
                    NAPI_AUTO_LENGTH,
                    onSharedObjectEvent,
                    soHolder,
                    &soEmitterFn) != napi_ok ||
                soEmitterFn == nullptr) {
              delete soHolder;
              clearPendingNapiException(state->env);
              throw std::runtime_error("Failed to create Expo SharedObject event callback");
            }
            if (napi_add_finalizer(
                    state->env,
                    soEmitterFn,
                    soHolder,
                    [](napi_env /*env*/, void* data, void* /*hint*/) {
                      delete static_cast<EventEmitterHolder*>(data);
                    },
                    nullptr,
                    nullptr) != napi_ok) {
              clearPendingNapiException(state->env);
            }
            callArkTSMethodRaw(
                state->env,
                state->arkTSRegistryRef,
                "setSharedObjectEventEmitter",
                1,
                &soEmitterFn,
                error);
          } catch (const std::exception& e) {
            error = ExpoNativeError{"ERR_HARMONY_MODULE", e.what()};
          }
        });

    if (error) {
      throw jsi::JSError(rt, makeJSIError(rt, error->code, error->message));
    }

    state->descriptorList.clear();
    state->descriptors.clear();
    if (descriptorsVal.isArray()) {
      for (const auto& item : std::get<ExpoValue::Array>(descriptorsVal.data)) {
        const auto* nameVal = item.findField("name");
        if (nameVal == nullptr || !nameVal->isString()) {
          continue;
        }
        ExpoModuleDescriptor desc;
        desc.name = std::get<std::string>(nameVal->data);
        if (state->descriptors.count(desc.name) > 0) {
          throw jsi::JSError(rt, "Duplicate Expo module: " + desc.name);
        }
        const auto* constVal = item.findField("constants");
        desc.constants = constVal != nullptr ? *constVal : ExpoValue{ExpoValue::Object{}};
        desc.properties = toPropertyList(item.findField("properties"));
        desc.classes = toClassList(item.findField("classes"));
        desc.methods = toStringList(item.findField("methods"));
        desc.syncMethods = toStringList(item.findField("syncMethods"));
        state->descriptorList.push_back(desc);
        state->descriptors.emplace(desc.name, std::move(desc));
      }
    }

    state->viewConfigs.clear();
    if (viewConfigsVal.isObject()) {
      for (const auto& entry : std::get<ExpoValue::Object>(viewConfigsVal.data)) {
        state->viewConfigs.emplace(entry.first, entry.second);
      }
    }

    state->cacheDir.clear();
    state->documentsDir.clear();
    if (directoriesVal.isArray()) {
      const auto& dirs = std::get<ExpoValue::Array>(directoriesVal.data);
      if (dirs.size() >= 1 && dirs[0].isString()) {
        state->cacheDir = std::get<std::string>(dirs[0].data);
      }
      if (dirs.size() >= 2 && dirs[1].isString()) {
        state->documentsDir = std::get<std::string>(dirs[1].data);
      }
    }

    state->coreVersion = versionVal.isString()
        ? std::get<std::string>(versionVal.data)
        : "57.0.26";

    jsi::Object expoObj = installCoreOnRuntime(rt, state, state->rnContext);

    auto installUIProp = jsi::PropNameID::forAscii(rt, "installOnUIRuntime");
    expoObj.setProperty(
        rt,
        installUIProp,
        jsi::Function::createFromHostFunction(
            rt,
            installUIProp,
            1,
            [state](
                jsi::Runtime& callRt,
                const jsi::Value& /*thisVal*/,
                const jsi::Value* args,
                size_t count) -> jsi::Value {
              return installOnUIRuntimeImpl(callRt, state, args, count);
            }));

    expo_harmony::ExpoCppRegistry::instance().installAll(rt);

    return jsi::Value::undefined();
  } catch (...) {
    rt.global().deleteProperty(rt, "expo");
    state->rnContext->clearJSIHandles();
    throw;
  }
}

} // namespace expo_harmony
