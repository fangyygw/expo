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
const expoPermissionsBase = loadRaw('expo-modules-core', 'ExpoPermissions', {
  '@kit.AbilityKit': {},
  './ExpoModule': expoModuleBase,
});
const core = { ...sharedObjectBase, ...expoModuleBase, ...moduleDsl, ...expoPermissionsBase };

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

function schedulerFixture(overrides = {}) {
  const requests = [];
  const data = new Map();
  let deliveredCount = 0;
  const reminders = {
    ReminderType: { REMINDER_TYPE_TIMER: 0, REMINDER_TYPE_CALENDAR: 1 },
    publishReminder: async (r) => {
      requests.push(r);
      return requests.length;
    },
    updateReminder: overrides.updateReminder
      ? overrides.updateReminder
      : async (id, r) => {
          requests[id - 1] = r;
        },
    cancelReminder: async (id) => {
      requests[id - 1] = undefined;
    },
    cancelAllReminders: async () => {
      requests.length = 0;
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
      return data.has(id) ? data.get(id) : null;
    }
    save(id, value) {
      if (value === null) data.delete(id);
      else data.set(id, value);
    }
    all(prefix = '') {
      return [...data.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => v);
    }
    nextId() {
      return 500 + requests.length;
    }
    slotTypeForItem() {
      return 1;
    }
    toPublicNotice(item) {
      return { identifier: item.identifier, content: item.content, trigger: item.trigger };
    }
    toPublicDelivery(delivery) {
      return { date: delivery.date, request: this.toPublicNotice(delivery.request) };
    }
    async deliver() {
      deliveredCount++;
    }
  }
  const { NotificationScheduler } = load('expo-notifications', 'NotificationScheduler', {
    '@ohos.notification': {
      SlotType: {
        UNKNOWN_TYPE: 0,
        SOCIAL_COMMUNICATION: 1,
        SERVICE_INFORMATION: 2,
        CONTENT_INFORMATION: 3,
        OTHER_TYPES: 0xffff,
      },
    },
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
    './NotificationStore': {
      Notice,
      NotificationStore,
      nonEmptyText: (v, fallback) => (typeof v === 'string' && v.length > 0 ? v : fallback),
    },
  });
  const module = new NotificationScheduler(host());
  module.initializeModule();
  return {
    module,
    requests,
    getDeliveredCount: () => deliveredCount,
    call: (method, ...args) => module.methods.get(method)(args),
  };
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
    month: 1,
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
    assert.equal(await next({ month: 3, weekday: 1, hour: 2, timezone: 'America/New_York' }), null);
    assert.equal(
      await next({
        month: 11,
        weekday: 1,
        weekdayOrdinal: 1,
        hour: 1,
        timezone: 'America/New_York',
      }),
      Date.UTC(2040, 10, 4, 5, 15)
    );
    assert.equal(await next({ month: 2, day: 31 }), null);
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
    await assert.rejects(
      call(
        'scheduleNotificationAsync',
        'subdaily',
        { title: 'hourly' },
        { type: 'calendar', minute: 15, repeats: true }
      ),
      { code: 'ERR_TRIGGER_UNSUPPORTED' }
    );
  } finally {
    module.destroy();
  }
});

test('scheduler handles past dates, null/channel triggers, and updateReminder 1700003 fallback', async () => {
  const { module, call, requests, getDeliveredCount } = schedulerFixture({
    updateReminder: async () => {
      const err = new Error('Reminder not found');
      err.code = 1700003;
      throw err;
    },
  });
  try {
    const pastTs = Date.now() - 60000;
    assert.equal(await call('getNextTriggerDateAsync', { type: 'date', timestamp: pastTs }), null);
    await call('scheduleNotificationAsync', 'past-id', { title: 'past' }, { type: 'date', timestamp: pastTs });
    assert.equal(getDeliveredCount(), 0);
    await assert.rejects(call('getNextTriggerDateAsync', null), {
      code: 'ERR_NOTIFICATIONS_INVALID_CALENDAR_TRIGGER',
    });
    await assert.rejects(call('getNextTriggerDateAsync', { type: 'channel', channelId: 'c1' }), {
      code: 'ERR_NOTIFICATIONS_INVALID_CALENDAR_TRIGGER',
    });
    await call('scheduleNotificationAsync', 'upd', { title: 'first' }, { type: 'timeInterval', seconds: 60 });
    await call('scheduleNotificationAsync', 'upd', { title: 'second' }, { type: 'timeInterval', seconds: 120 });
    assert.equal(requests.length, 2);
    assert.equal(requests[1].title, 'second');
  } finally {
    module.destroy();
  }
});

test('NotificationStore suppresses active foreground without handler, uses non-empty text and clears timeout', async () => {
  const published = [];
  const prefsMap = new Map();
  const notifications = {
    SlotType: { SOCIAL_COMMUNICATION: 1, SERVICE_INFORMATION: 2, CONTENT_INFORMATION: 3, OTHER_TYPES: 0xffff },
    ContentType: { NOTIFICATION_CONTENT_BASIC_TEXT: 0 },
    addSlot: async () => {},
    publish: async (req) => published.push(req),
    setBadgeNumber: async () => {},
  };
  const { NotificationStore, Notice } = load('expo-notifications', 'NotificationStore', {
    '@kit.ArkTS': { util: { generateRandomUUID: () => 'tok-' + Math.random() } },
    '@kit.AbilityKit': {
      wantAgent: {
        OperationType: { START_ABILITY: 1 },
        WantAgentFlags: { UPDATE_PRESENT_FLAG: 1 },
        getWantAgent: async (info) => info,
      },
    },
    '@kit.ArkData': {
      preferences: {
        getPreferencesSync: () => ({
          getSync: (k, d) => (prefsMap.has(k) ? prefsMap.get(k) : d),
          putSync: (k, v) => prefsMap.set(k, v),
          deleteSync: (k) => prefsMap.delete(k),
          getAllSync: () => Object.fromEntries(prefsMap.entries()),
          flush: async () => {},
        }),
      },
    },
    '@kit.NotificationKit': { notificationManager: notifications },
  });
  const ctx = host();
  ctx.appState = 'active';
  const store = new NotificationStore(ctx);
  await store.deliver(new Notice('n1', { title: '' }, null));
  assert.equal(published.length, 0);
  await store.publish(new Notice('n2', { title: 'Only Title' }, null), {
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
  });
  assert.equal(published.length, 1);
  assert.equal(published[0].content.normal.title, 'Only Title');
  assert.ok(published[0].content.normal.text.length > 0);
  assert.equal(published[0].notificationSlotType, 1);
});

test('ChannelGroupManager hydrates channels array and delete returns null', async () => {
  const prefsMap = new Map();
  class NotificationStore {
    read(k) {
      return prefsMap.has(k) ? JSON.parse(prefsMap.get(k)) : null;
    }
    save(k, v) {
      if (v === null) prefsMap.delete(k);
      else prefsMap.set(k, JSON.stringify(v));
    }
    all(prefix) {
      return [...prefsMap.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => JSON.parse(v));
    }
  }
  const { ChannelManager, NotificationChannelRecord } = load('expo-notifications', 'ChannelManager', {
    '@kit.NotificationKit': { notificationManager: { addSlot: async () => {} } },
    './NotificationStore': { NotificationStore, slotTypeFor: () => 2 },
  });
  const { ChannelGroupManager } = load('expo-notifications', 'ChannelGroupManager', {
    './ChannelManager': { NotificationChannelRecord },
    './NotificationStore': { NotificationStore },
  });
  const ctx = host();
  const cm = new ChannelManager(ctx);
  cm.initializeModule();
  const gm = new ChannelGroupManager(ctx);
  gm.initializeModule();
  await gm.methods.get('setNotificationChannelGroupAsync')(['g1', { name: 'Group 1' }]);
  await cm.methods.get('setNotificationChannelAsync')(['c1', { name: 'Ch 1', importance: 5, groupId: 'g1' }]);
  const group = await gm.methods.get('getNotificationChannelGroupAsync')(['g1']);
  assert.equal(group.channels.length, 1);
  assert.equal(group.channels[0].id, 'c1');
  assert.equal(await cm.methods.get('deleteNotificationChannelAsync')(['c1']), null);
  assert.equal(await gm.methods.get('deleteNotificationChannelGroupAsync')(['g1']), null);
});

test('NotificationPermissionsModule reports undetermined before ask and persists denial on 1600004', async () => {
  const prefsMap = new Map();
  let enabled = false;
  let throwCode = 1600004;
  class NotificationStore {
    read(k) {
      return prefsMap.has(k) ? JSON.parse(prefsMap.get(k)) : null;
    }
    save(k, v) {
      if (v === null) prefsMap.delete(k);
      else prefsMap.set(k, JSON.stringify(v));
    }
  }
  const { NotificationPermissionsModule } = load('expo-notifications', 'NotificationPermissionsModule', {
    '@kit.NotificationKit': {
      notificationManager: {
        isNotificationEnabled: async () => enabled,
        requestEnableNotification: async () => {
          const e = new Error('denied');
          e.code = throwCode;
          throw e;
        },
      },
    },
    './NotificationStore': { NotificationStore },
  });
  const mod = new NotificationPermissionsModule(host());
  mod.initializeModule();
  const before = await mod.methods.get('getPermissionsAsync')();
  assert.equal(before.status, 'undetermined');
  assert.equal(before.canAskAgain, true);
  const after = await mod.methods.get('requestPermissionsAsync')();
  assert.equal(after.status, 'denied');
  assert.equal(after.canAskAgain, false);
  const secondRead = await mod.methods.get('getPermissionsAsync')();
  assert.equal(secondRead.status, 'denied');
  assert.equal(secondRead.canAskAgain, false);
  throwCode = 1600003;
  await assert.rejects(mod.methods.get('requestPermissionsAsync')(), {
    code: 'ERR_NOTIFICATIONS_PERMISSION',
  });
});

test('NotificationsEmitter queues cold-start responses and handles Push Kit clicks', async () => {
  const prefsMap = new Map();
  class Delivery {
    constructor(request) {
      this.date = 12345;
      this.request = request;
    }
  }
  class Notice {
    constructor(identifier, content, trigger) {
      Object.assign(this, { identifier, content, trigger });
    }
  }
  class NotificationStore {
    read(k) {
      return prefsMap.has(k) ? JSON.parse(prefsMap.get(k)) : null;
    }
    toPublicDelivery(d) {
      return d;
    }
  }
  const { NotificationsEmitter } = load('expo-notifications', 'NotificationsEmitter', {
    './PushManager': { drainExpoPush: () => {} },
    './NotificationStore': { Delivery, Notice, NotificationStore },
  });
  const ctx = host();
  const emitter = new NotificationsEmitter(ctx);
  emitter.initializeModule();
  emitter.onWant({ parameters: { messageId: 'push-1', title: 'Hi', body: 'There' } });
  assert.equal(emitter.syncMethods.get('getLastNotificationResponse')().notification.request.identifier, 'push-1');
  emitter.observe('onDidReceiveNotificationResponse', true);
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(ctx.events.length, 1);
  assert.equal(ctx.events[0].data.notification.request.identifier, 'push-1');
});

test('PushManager parses nested notification payload and ignores tokenUpdate 801', async () => {
  const listeners = new Map();
  const service = {
    getToken: async () => 'tok-ok',
    on: () => {
      const e = new Error('unsupported');
      e.code = 801;
      throw e;
    },
    off: () => {},
    receiveMessage: (name, ability, cb) => listeners.set(name, cb),
  };
  class Delivery {
    constructor(request) {
      this.date = 1000;
      this.request = request;
    }
  }
  class Notice {
    constructor(identifier, content, trigger) {
      Object.assign(this, { identifier, content, trigger });
    }
  }
  class NotificationStore {
    toPublicDelivery(d) {
      return d;
    }
    async deliver() {}
  }
  const { PushManager, installExpoPush } = load('expo-notifications', 'PushManager', {
    '@kit.ArkTS': { util: { generateRandomUUID: () => 'uuid-1' } },
    '@kit.PushKit': { pushService: service },
    '@expo-rnoh/expo-task-manager': { TaskStore: class { list() { return []; } } },
    './NotificationStore': { Delivery, Notice, NotificationStore },
  });
  const ctx = host();
  ctx.observing.add('ExpoNotificationsEmitter:onDidReceiveNotification');
  const manager = new PushManager(ctx);
  manager.initializeModule();
  const cleanup = installExpoPush({ context: ctx.ability });
  assert.equal(await manager.methods.get('getDevicePushTokenAsync')(), 'tok-ok');
  listeners.get('DEFAULT')({
    data: JSON.stringify({ notification: { title: 'Nested Title', body: 'Nested Body' }, messageId: 'm1' }),
  });
  assert.equal(ctx.events.length, 1);
  assert.equal(ctx.events[0].data.request.content.title, 'Nested Title');
  assert.equal(ctx.events[0].data.request.content.body, 'Nested Body');
  cleanup();
  manager.destroy();
});
