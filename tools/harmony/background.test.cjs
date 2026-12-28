// Exercise the shipped ArkTS logic against deterministic, in-memory native services.
// No device, account, network, notification or system permission is used.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const ts = require('typescript');

function loadRaw(name, file, overrides = {}, globals = {}) {
  const source = fs.readFileSync(
    path.resolve(__dirname, '../../packages', name, 'harmony/library/src/main/ets', file + '.ets'),
    'utf8'
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exported = {};
  const get = (key) => {
    assert.ok(Object.hasOwn(overrides, key), 'Unexpected native import ' + key);
    return overrides[key];
  };
  const runtime = { canIUse: () => true, ...globals };
  Reflect.apply(new Function('exports', 'require', ...Object.keys(runtime), outputText), null, [
    exported,
    get,
    ...Object.values(runtime),
  ]);
  return exported;
}
const sharedObjectBase = loadRaw('expo-modules-core', 'SharedObject', {});
const expoModuleBase = loadRaw('expo-modules-core', 'ExpoModule', {
  '@kit.AbilityKit': {},
  './SharedObject': sharedObjectBase,
});
const moduleDsl = loadRaw('expo-modules-core', 'ModuleDefinition', {
  '@kit.AbilityKit': {},
  './ExpoModule': expoModuleBase,
});
const core = { ...sharedObjectBase, ...expoModuleBase, ...moduleDsl };

function load(name, file, overrides, globals = {}) {
  return loadRaw(
    name,
    file,
    {
      '@kit.ArkTS': { util: { generateRandomUUID: () => randomUUID() } },
      '@expo-rnoh/expo-modules-core': core,
      ...overrides,
    },
    globals
  );
}

function host() {
  const events = [];
  return {
    events,
    observing: new Set(),
    ability: {
      filesDir: '/unit',
      abilityInfo: { name: 'TestAbility' },
      applicationInfo: { name: 'dev.expo.example' },
    },
    emit: (topic, data) => events.push({ topic, data }),
    sendModuleEvent(mod, evt, data) {
      this.emit('expo:' + mod + ':' + evt, data);
    },
  };
}

function taskFixture() {
  const state = new Map();
  const files = new Map();
  const prefs = {
    getSync: (key, other) => state.get(key) ?? other,
    putSync: (key, val) => state.set(key, val),
    deleteSync: (key) => state.delete(key),
    flush: async () => {},
  };
  const io = {
    OpenMode: { CREATE: 1, WRITE_ONLY: 2 },
    accessSync: (file) => file === '/unit/expo-pending-work/' || files.has(file),
    mkdirSync: () => {},
    openSync: (file) => ({ fd: file }),
    writeSync: (file, value) => files.set(file, value),
    closeSync: () => {},
    fsyncSync: () => {},
    renameSync: (a, b) => {
      files.set(b, files.get(a));
      files.delete(a);
    },
    readTextSync: (file) => files.get(file),
    unlinkSync: (file) => files.delete(file),
    listFileSync: () => [...files.keys()].map((value) => path.basename(value)),
    createWatcher: () => ({ start() {}, stop() {} }),
  };
  const loader = load('unimodules-app-loader', 'AppLoader', { '@kit.CoreFileKit': { fileIo: io } });
  const jobs = new Map();
  const work = {
    NetworkType: { NETWORK_TYPE_ANY: 0 },
    startWork: (task) => jobs.set(task.workId, task),
    stopWork: (task) => jobs.delete(task.workId),
  };
  const api = load('expo-task-manager', 'TaskStore', {
    '@kit.ArkData': { preferences: { getPreferencesSync: () => prefs } },
    '@kit.BackgroundTasksKit': { workScheduler: work },
    '@expo-rnoh/unimodules-app-loader': loader,
  });
  const context = host();
  return {
    jobs,
    work,
    context,
    loader: new loader.AppLoader('/unit'),
    store: new api.TaskStore(context),
  };
}

test('pending work survives detach, is coalesced, and only the matching executor can acknowledge it', async () => {
  const { store, context, loader } = taskFixture();
  await store.register('demo', 'expo-background-task', { minimumInterval: 15 });
  const task = store.get('demo');
  loader.enqueue(task.workId, 'demo');
  loader.enqueue(task.workId, 'demo');
  assert.equal(loader.pending().length, 1);
  assert.equal(context.events.length, 0);
  store.attach(true);
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(context.events.length, 1);
  const { eventId } = context.events[0].data.executionInfo;
  store.finish('wrong', eventId);
  assert.equal(loader.pending().length, 1);
  store.finish('demo', eventId);
  assert.deepEqual(loader.pending(), []);
  loader.enqueue(task.workId, 'demo');
  assert.equal(context.events.length, 2);
  loader.stop(task.workId);
  assert.equal(context.events.at(-1).topic, 'expo:ExpoBackgroundTask:onTasksExpired');
  await store.remove('demo');
  assert.deepEqual(loader.pending(), []);
  store.destroy();
});

test('concurrent task registration retains both entries, respects the platform minimum and rolls back replacements', async () => {
  const { store, jobs, work } = taskFixture();
  await Promise.all([
    store.register('first', 'backgroundFetch', { minimumInterval: 4 }),
    store.register('second', 'expo-background-task', {}),
  ]);
  assert.equal(jobs.size, 2);
  const id = store.get('first').workId;
  assert.equal(jobs.get(id).repeatCycleTime, 7200000);
  assert.equal(jobs.get(store.get('second').workId).repeatCycleTime, 43200000);
  await assert.rejects(store.register('first', 'backgroundFetch', { minimumInterval: -1 }), {
    code: 'ERR_TASK_MANAGER_INVALID_INTERVAL',
  });
  const original = work.startWork;
  work.startWork = (task) => {
    if (task.repeatCycleTime > 7200000) throw Error('rejected');
    original(task);
  };
  await assert.rejects(
    store.register('first', 'backgroundFetch', { minimumInterval: 9000 }),
    /rejected/
  );
  assert.equal(jobs.get(id).repeatCycleTime, 7200000);
  assert.equal(store.get('first').options.minimumInterval, 4);
  await assert.rejects(store.remove('first', 'geofencing'), { code: 'ERR_TASK_MANAGER_CONFLICT' });
  let stopped = 0;
  await store.bind('local', 'location', {}, async () => {
    stopped++;
  });
  assert.equal(jobs.size, 2);
  await store.remove('local');
  assert.equal(stopped, 1);
});

function schedulerFixture() {
  const requests = [];
  const data = new Map();
  const reminders = {
    ReminderType: { REMINDER_TYPE_TIMER: 0, REMINDER_TYPE_CALENDAR: 1 },
    publishReminder: async (r) => {
      requests.push(r);
      return requests.length;
    },
    updateReminder: async (id, r) => {
      requests[id - 1] = r;
    },
    cancelReminder: async (id) => {
      requests[id - 1] = undefined;
    },
  };
  class Notice {
    constructor(identifier, content, trigger) {
      Object.assign(this, { identifier, content, trigger });
    }
  }
  class NotificationStore {
    prefs = { flush: async () => {} };
    read(id) {
      return data.get(id);
    }
    save(id, value) {
      if (value === null) data.delete(id);
      else data.set(id, value);
    }
    all() {
      return [...data.values()];
    }
    nextId() {
      return 500 + requests.length;
    }
  }
  const { NotificationScheduler } = load('expo-notifications', 'NotificationScheduler', {
    '@kit.BackgroundTasksKit': { reminderAgentManager: reminders },
    '@kit.BasicServicesKit': { deviceInfo: { sdkApiVersion: 26 } },
    '@kit.NotificationKit': {},
    '@kit.LocalizationKit': {
      i18n: {
        TimeZone: { getAvailableIDs: () => ['Asia/Shanghai', 'America/New_York'] },
        getTimeZone: (zone) => ({
          getOffset: (ms) => {
            if (zone === undefined) return -new Date(ms).getTimezoneOffset() * 60000;
            if (zone === 'Asia/Shanghai') return 8 * 3600000;
            if (zone === 'America/New_York')
              return (
                (ms >= Date.UTC(2040, 2, 11, 7) && ms < Date.UTC(2040, 10, 4, 6) ? -4 : -5) *
                3600000
              );
            return 0;
          },
        }),
      },
    },
    './NotificationStore': { Notice, NotificationStore },
  });
  const module = new NotificationScheduler(host());
  module.initializeModule();
  return { module, requests, call: (method, ...args) => module.methods.get(method)(args) };
}

test('a foreground resume retries a failed delivery without repeating an in-flight task', async () => {
  const { context, loader, store } = taskFixture();
  context.appState = 'background';
  await store.register('retry', 'backgroundFetch', { minimumInterval: 7200 });
  store.attach(true);
  await new Promise((resolve) => setTimeout(resolve, 5));
  const emit = context.emit;
  context.emit = () => {
    throw new Error('simulated runtime suspend');
  };
  store.dispatchScheduled('retry');
  assert.equal(loader.pending().length, 1);
  context.appState = 'active';
  context.emit = emit;
  store.resume();
  store.resume();
  assert.equal(context.events.length, 1);
  const info = context.events[0].data.executionInfo;
  assert.equal(info.appState, 'active');
  store.finish('retry', info.eventId);
  assert.equal(loader.pending().length, 0);
  store.attach(false);
  store.attach(true);
  store.destroy();
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(context.events.length, 1);
});

test('weekday and month conversion, invalid inputs, replacement and cancellation', async () => {
  const { module, requests, call } = schedulerFixture();
  try {
    await call(
      'scheduleNotificationAsync',
      'test',
      { title: 'weekly' },
      { type: 'weekly', weekday: 1, hour: 12, minute: 40 }
    );
    assert.deepEqual(requests[0].daysOfWeek, [7]);
    assert.equal(requests[0].dateTime.hour, 12);
    assert.equal((await call('getAllScheduledNotificationsAsync')).length, 1);
    await call(
      'scheduleNotificationAsync',
      'test',
      { title: 'yearly' },
      { type: 'yearly', month: 0, day: 2, hour: 9, minute: 30 }
    );
    assert.equal(requests.length, 1);
    assert.deepEqual(requests[0].repeatMonths, [1]);
    assert.deepEqual(requests[0].repeatDays, [2]);
    await assert.rejects(
      call(
        'scheduleNotificationAsync',
        'test',
        {},
        { type: 'timeInterval', seconds: 60, repeats: true }
      ),
      { code: 'ERR_TRIGGER_UNSUPPORTED' }
    );
    assert.equal(requests[0].title, 'yearly');
    await assert.rejects(call('getNextTriggerDateAsync', { type: 'weekly', weekday: 8 }), {
      code: 'ERR_TRIGGER',
    });
    await call('cancelScheduledNotificationAsync', 'test');
    assert.equal(requests[0], undefined);
    assert.deepEqual(await call('getAllScheduledNotificationsAsync'), []);
  } finally {
    module.destroy();
  }
});

test('unconfigured Push Kit makes no token request; callback registration is reversible', async () => {
  const listeners = new Map();
  let calls = 0;
  const service = {
    getToken: async () => {
      calls++;
      return 'fixture';
    },
    on: (name, ability, cb) => listeners.set(name, cb),
    off: (name) => listeners.delete(name),
    receiveMessage: (name, ability, cb) => listeners.set(name, cb),
  };
  const { PushManager, installExpoPush } = load('expo-notifications', 'PushManager', {
    '@kit.PushKit': { pushService: service },
    '@expo-rnoh/expo-task-manager': {},
    './NotificationStore': {},
  });
  const ctx = host();
  const manager = new PushManager(ctx);
  manager.initializeModule();
  await assert.rejects(manager.methods.get('getDevicePushTokenAsync')(), {
    code: 'ERR_PUSH_NOT_CONFIGURED',
  });
  assert.equal(calls, 0);
  const cleanup = installExpoPush({ context: ctx.ability });
  assert.equal(await manager.methods.get('getDevicePushTokenAsync')(), 'fixture');
  ctx.observing.add('ExpoPushTokenManager:onDevicePushToken');
  listeners.get('tokenUpdate')('fixture2');
  assert.equal(ctx.events[0].data.devicePushToken, 'fixture2');
  cleanup();
  assert.ok(!listeners.has('tokenUpdate'));
  manager.destroy();
});

test('calendar conversion supports offsets, ordinals, DST gaps and invalid dates', async () => {
  const { module, call, requests } = schedulerFixture();
  const trigger = {
    type: 'calendar',
    year: 2040,
    month: 0,
    hour: 9,
    minute: 15,
    timezone: 'Asia/Shanghai',
    weekday: 2,
    weekdayOrdinal: 2,
  };
  const next = (extra) => call('getNextTriggerDateAsync', { ...trigger, ...extra });
  try {
    assert.equal(await next({}), Date.UTC(2040, 0, 9, 1, 15));
    assert.equal(await next({ weekdayOrdinal: -1 }), Date.UTC(2040, 0, 30, 1, 15));
    assert.equal(await next({ weekOfYear: 2 }), Date.UTC(2040, 0, 9, 1, 15));
    assert.equal(await next({ month: 2, weekday: 1, hour: 2, timezone: 'America/New_York' }), null);
    assert.equal(
      await next({
        month: 10,
        weekday: 1,
        weekdayOrdinal: 1,
        hour: 1,
        timezone: 'America/New_York',
      }),
      Date.UTC(2040, 10, 4, 5, 15)
    );
    assert.equal(await next({ month: 1, day: 31 }), null);
    await assert.rejects(next({ timezone: 'invalid' }), /timezone/);
    await assert.rejects(next({ weekdayOrdinal: 0 }), /ordinal/);
    await call('scheduleNotificationAsync', 'timezone', { title: 'one-shot' }, trigger);
    const local = new Date(Date.UTC(2040, 0, 9, 1, 15));
    assert.equal(requests[0].dateTime.hour, local.getHours());
    assert.equal(requests[0].dateTime.day, local.getDate());
    await assert.rejects(
      call('scheduleNotificationAsync', 'unsupported', {}, { ...trigger, repeats: true }),
      { code: 'ERR_TRIGGER_UNSUPPORTED' }
    );
  } finally {
    module.destroy();
  }
});
