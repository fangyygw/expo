#include "ExpoGL.h"
#include "ExpoCppRegistry.h"
#include "EXGLNativeApi.h"
#include "EXGLContextManager.h"
#include "EXGLNativeContext.h"
#include <EGL/egl.h>
#include <native_window/external_window.h>
#include <algorithm>
#include <atomic>
#include <cerrno>
#include <cmath>
#include <condition_variable>
#include <cstdlib>
#include <future>
#include <thread>

namespace expo_gl {
using namespace facebook::jsi;

namespace {
constexpr size_t kMaxFrame = 64 * 1024 * 1024;

GLint dimension(Runtime& rt, const Object& params, const char* key, int min) {
  double value = params.getProperty(rt, key).asNumber();
  if (!std::isfinite(value) || std::floor(value) != value || value < min || value > 0x3fffffff) {
    throw JSError(rt, "Invalid snapshot rectangle");
  }
  return static_cast<GLint>(value);
}

// Pixel-store offsets and a bound PBO otherwise change the meaning of the output pointer.
struct PixelStoreGuard {
  GLint packBuffer{}, alignment{}, rowLength{}, skipRows{}, skipPixels{};
  PixelStoreGuard() {
    glGetIntegerv(GL_PIXEL_PACK_BUFFER_BINDING, &packBuffer);
    glGetIntegerv(GL_PACK_ALIGNMENT, &alignment);
    glGetIntegerv(GL_PACK_ROW_LENGTH, &rowLength);
    glGetIntegerv(GL_PACK_SKIP_ROWS, &skipRows);
    glGetIntegerv(GL_PACK_SKIP_PIXELS, &skipPixels);
    glBindBuffer(GL_PIXEL_PACK_BUFFER, 0);
    glPixelStorei(GL_PACK_ALIGNMENT, 1);
    glPixelStorei(GL_PACK_ROW_LENGTH, 0);
    glPixelStorei(GL_PACK_SKIP_ROWS, 0);
    glPixelStorei(GL_PACK_SKIP_PIXELS, 0);
  }
  ~PixelStoreGuard() {
    glPixelStorei(GL_PACK_ALIGNMENT, alignment);
    glPixelStorei(GL_PACK_ROW_LENGTH, rowLength);
    glPixelStorei(GL_PACK_SKIP_ROWS, skipRows);
    glPixelStorei(GL_PACK_SKIP_PIXELS, skipPixels);
    glBindBuffer(GL_PIXEL_PACK_BUFFER, packBuffer);
  }
};
} // namespace

// EXGL enqueues operations from Hermes. Blocking WebGL calls wait for flush
// on this GL thread, which is the sole owner of the EGL context.
class Context final : public HostObject {
 public:
  EXGLContextId id = EXGLContextCreate();
  void start(Runtime& rt, const std::string& surface) {
    if (!id) throw JSError(rt, "Failed to create EXGLContext");
    std::promise<bool> initialized;
    auto ready=initialized.get_future();
    worker=std::thread([this,surface,&initialized]{
      auto display=eglGetDisplay(EGL_DEFAULT_DISPLAY);
      EGLConfig config=nullptr;
      EGLint found=0;
      const EGLint attrs[]={EGL_SURFACE_TYPE,surface.empty()?EGL_PBUFFER_BIT:EGL_WINDOW_BIT,
        EGL_RENDERABLE_TYPE,EGL_OPENGL_ES3_BIT,EGL_RED_SIZE,8,EGL_GREEN_SIZE,8,EGL_BLUE_SIZE,8,
        EGL_ALPHA_SIZE,8,EGL_DEPTH_SIZE,16,EGL_STENCIL_SIZE,8,EGL_NONE};
      const EGLint fallbackAttrs[]={EGL_SURFACE_TYPE,surface.empty()?EGL_PBUFFER_BIT:EGL_WINDOW_BIT,
        EGL_RENDERABLE_TYPE,EGL_OPENGL_ES3_BIT,EGL_RED_SIZE,8,EGL_GREEN_SIZE,8,EGL_BLUE_SIZE,8,
        EGL_ALPHA_SIZE,8,EGL_DEPTH_SIZE,16,EGL_NONE};
      EGLSurface target=EGL_NO_SURFACE;
      EGLContext ctx=EGL_NO_CONTEXT;
      OHNativeWindow* window=nullptr;
      if(eglInitialize(display,nullptr,nullptr)&&
         ((eglChooseConfig(display,attrs,&config,1,&found)&&found)||
          (eglChooseConfig(display,fallbackAttrs,&config,1,&found)&&found))){
        const EGLint contextAttrs[]={EGL_CONTEXT_CLIENT_VERSION,3,EGL_NONE};
        ctx=eglCreateContext(display,config,EGL_NO_CONTEXT,contextAttrs);
        if(surface.empty()){
          const EGLint dims[]={EGL_WIDTH,1,EGL_HEIGHT,1,EGL_NONE};
          target=eglCreatePbufferSurface(display,config,dims);
        }else{
          char* endptr=nullptr;
          errno=0;
          unsigned long long surfaceId=std::strtoull(surface.c_str(),&endptr,10);
          if(errno==0&&endptr!=surface.c_str()&&*endptr=='\0'&&
             OH_NativeWindow_CreateNativeWindowFromSurfaceId(surfaceId,&window)==0){
            target=eglCreateWindowSurface(display,config,reinterpret_cast<EGLNativeWindowType>(window),nullptr);
          }
        }
      }
      bool ok=ctx!=EGL_NO_CONTEXT&&target!=EGL_NO_SURFACE&&eglMakeCurrent(display,target,target,ctx);
      initialized.set_value(ok);
      while(ok){
        std::unique_lock lock(mutex);
        wake.wait(lock,[this]{return pending || stopping;});
        if(stopping){
          lock.unlock();
          EXGLContextFlush(id);
          break;
        }
        pending=false;
        lock.unlock();
        EXGLContextFlush(id);
        if(EXGLContextNeedsRedraw(id)){
          if(window)eglSwapBuffers(display,target);
          EXGLContextDrawEnded(id);
        }
      }
      if(ok)eglMakeCurrent(display,EGL_NO_SURFACE,EGL_NO_SURFACE,EGL_NO_CONTEXT);
      if(target!=EGL_NO_SURFACE)eglDestroySurface(display,target);
      if(ctx!=EGL_NO_CONTEXT)eglDestroyContext(display,ctx);
      if(window)OH_NativeWindow_DestroyNativeWindow(window);
      eglReleaseThread();
    });
    if(!ready.get()) throw JSError(rt,"Failed to initialize EGL surface");
    EXGLInstallWebGLBindings(&rt);
    EXGLContextPrepare(&rt,id,[this]{
      std::lock_guard lock(mutex);
      pending=true;
      wake.notify_one();
    });
  }
  void close(){
    EXGLContextId targetId = 0;
    {
      std::lock_guard<std::mutex> closeLock(closeMutex);
      if(closed.exchange(true)||!id)return;
      {
        std::lock_guard lock(mutex);
        stopping=true;
        wake.notify_one();
      }
      if(worker.joinable()&&worker.get_id()!=std::this_thread::get_id()){
        worker.join();
      }
      targetId=id;
      id=0;
    }
    if(targetId){
      EXGLContextDestroy(targetId);
    }
  }
  bool isClosed() const { return closed.load(); }
  ~Context() override { close(); }
 private:
  std::thread worker;
  std::mutex closeMutex;
  std::mutex mutex;
  std::condition_variable wake;
  std::atomic<bool> closed{false};
  bool stopping=false;
  bool pending=false;
};

Value invokeJsi(Runtime& rt, const Value* args, size_t count){
  if(count!=2) throw JSError(rt,"Invalid ExpoGL operation");
  auto op=args[0].asString(rt).utf8(rt);
  if(op=="create"){
    auto ctx=std::make_shared<Context>();
    ctx->start(rt,args[1].asString(rt).utf8(rt));
    Object result(rt);
    result.setProperty(rt,"id",static_cast<double>(ctx->id));
    // Worklets transfers this HostFunction, not a pointer to the Hermes runtime.
    // Resolve the GL context under its lifetime lock on the calling UI runtime.
    result.setProperty(rt, "installOnUI", Function::createFromHostFunction(
      rt, PropNameID::forAscii(rt, "installOnUI"), 0,
      [id = ctx->id](Runtime& ui, const Value&, const Value*, size_t) -> Value {
        auto [active, lock] = expo::gl_cpp::ContextGet(id);
        if (!active) throw JSError(ui, "GL context was destroyed");
        expo::gl_cpp::createWebGLRenderer(ui, active, active->initialGlesContext, ui.global());
        active->tryRegisterOnJSRuntimeDestroy(ui);
        return Value::undefined();
      }));
    result.setProperty(rt,"context",Object::createFromHostObject(rt,ctx));
    return result;
  }
  auto handle=args[1].asObject(rt);
  if (op == "readFrame") {
    auto host = handle.getPropertyAsObject(rt, "context").getHostObject<Context>(rt);
    if (!host || host->isClosed() || !host->id) throw JSError(rt, "GL context is closed");
    const GLint x = dimension(rt, handle, "x", 0);
    const GLint y = dimension(rt, handle, "y", 0);
    const GLint width = dimension(rt, handle, "width", 1);
    const GLint height = dimension(rt, handle, "height", 1);
    auto flipVal = handle.getProperty(rt, "flip");
    const bool flip = flipVal.isBool() && flipVal.getBool();
    if (static_cast<uint64_t>(width) * height * 4 > kMaxFrame) {
      throw JSError(rt, "Snapshot exceeds 64 MiB RGBA limit");
    }
    const size_t byteCount = static_cast<size_t>(width) * static_cast<size_t>(height) * 4;
    auto ab = rt.global()
                  .getPropertyAsFunction(rt, "ArrayBuffer")
                  .callAsConstructor(rt, static_cast<double>(byteCount))
                  .asObject(rt)
                  .getArrayBuffer(rt);
    uint8_t* dst = ab.data(rt);
    auto [gl, lock] = expo::gl_cpp::ContextGet(host->id);
    if (!gl) throw JSError(rt, "Missing GL context");
    bool complete = false;
    gl->addBlockingToNextBatch([&] {
      if (glCheckFramebufferStatus(GL_READ_FRAMEBUFFER) != GL_FRAMEBUFFER_COMPLETE) return;
      PixelStoreGuard guard;
      glReadPixels(x, y, width, height, GL_RGBA, GL_UNSIGNED_BYTE, dst);
      if (!flip) {
        const size_t stride = static_cast<size_t>(width) * 4;
        for (GLint row = 0; row < height / 2; ++row) {
          std::swap_ranges(
              dst + stride * row,
              dst + stride * (row + 1),
              dst + stride * (height - row - 1));
        }
      }
      complete = true;
    });
    if (!complete) throw JSError(rt, "Incomplete snapshot framebuffer");
    return ab;
  }
  if(op!="destroy"||!handle.isHostObject<Context>(rt))throw JSError(rt,"Invalid GL context");
  handle.getHostObject<Context>(rt)->close();
  return Value(true);
}

__attribute__((used)) static const expo_harmony::AutoRegisterCppRuntimeInstaller
    g_registerExpoGL([](Runtime& rt) {
      EXGLInstallWebGLBindings(&rt);
      auto expoVal = rt.global().getProperty(rt, "expo");
      if (!expoVal.isObject()) {
        return;
      }
      auto expoObj = expoVal.asObject(rt);
      expoObj.setProperty(
          rt,
          "__glInvoke",
          Function::createFromHostFunction(
              rt,
              PropNameID::forAscii(rt, "__glInvoke"),
              2,
              [](Runtime& callRt, const Value&, const Value* argv, size_t count) -> Value {
                return invokeJsi(callRt, argv, count);
              }));
    });

}
