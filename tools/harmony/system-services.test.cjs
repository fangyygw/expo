const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadRaw(file, imports = {}, globals = {}) {
  const code = fs.readFileSync(path.resolve(__dirname, '../../packages', file), 'utf8');
  const exports = {};
  const { outputText } = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const requireLocal = (name) => {
    assert.ok(Object.hasOwn(imports, name), name);
    return imports[name];
  };
  new Function('exports', 'require', ...Object.keys(globals), outputText)(
    exports,
    requireLocal,
    ...Object.values(globals)
  );
  return exports;
}
const sharedObjectBase = loadRaw(
  'expo-modules-core/harmony/library/src/main/ets/SharedObject.ets',
  {}
);
const expoArgsBase = loadRaw('expo-modules-core/harmony/library/src/main/ets/ExpoArgs.ets', {
  './SharedObject': { ExpoError: sharedObjectBase.ExpoError },
});
const expoTypesBase = loadRaw('expo-modules-core/harmony/library/src/main/ets/ExpoTypes.ets', {
  './ExpoArgs': expoArgsBase,
  './SharedObject': sharedObjectBase,
});
const expoModuleBase = loadRaw('expo-modules-core/harmony/library/src/main/ets/ExpoModule.ets', {
  '@kit.AbilityKit': {},
  './SharedObject': sharedObjectBase,
});
const moduleDsl = loadRaw('expo-modules-core/harmony/library/src/main/ets/ModuleDefinition.ets', {
  '@kit.AbilityKit': {},
  './ExpoModule': expoModuleBase,
  './ExpoTypes': expoTypesBase,
});
const context = {
  ability: { applicationInfo: { name: 'sample' }, abilityInfo: { name: 'Main' } },
  emit() {},
  sendModuleEvent(mod, evt, data) {
    this.emit('expo:' + mod + ':' + evt, data);
  },
};
const core = {
  ...sharedObjectBase,
  ...expoModuleBase,
  ...moduleDsl,
  ExpoPermissions: class {},
};
function compile(file, imports = {}, globals = {}) {
  return loadRaw(
    file,
    { '@expo-rnoh/expo-modules-core': core, ...imports },
    globals
  );
}
function bridge(module) {
  module.initializeModule?.();
  const native = Object.fromEntries(
    [...module.methods].map(([key, call]) => [
      key,
      async (...args) => {
        const result = await call(JSON.parse(JSON.stringify(args)));
        return result === undefined ? undefined : JSON.parse(JSON.stringify(result));
      },
    ])
  );
  return { 'expo-modules-core': { ...core, requireNativeModule: () => native } };
}
function attachClassInstance(cls, self, wrapValue, unwrapValue) {
  const proxy = { __raw: self };
  for (const [name, prop] of cls.properties) {
    Object.defineProperty(proxy, name, {
      enumerable: true,
      get: () => prop.getter([self]),
      set: prop.setter ? (v) => prop.setter([self, unwrapValue(v)]) : undefined,
    });
  }
  for (const [name, fn] of cls.syncMethods) {
    proxy[name] = (...args) => {
      const res = fn([self, ...args.map(unwrapValue)]);
      return res === self ? proxy : wrapValue(res);
    };
  }
  for (const [name, fn] of cls.methods) {
    proxy[name] = async (...args) => wrapValue(await fn([self, ...args.map(unwrapValue)]));
  }
  return proxy;
}
function bridgeModule(module) {
  module.initializeModule?.();
  const wrapValue = (value) => {
    if (Array.isArray(value)) return value.map(wrapValue);
    if (value && value.__expo_native_shared_object__ && value.__expo_class_name__) {
      const targetCls = module.classes.get(value.__expo_class_name__);
      return targetCls ? attachClassInstance(targetCls, value, wrapValue, unwrapValue) : value;
    }
    return value;
  };
  const unwrapValue = (value) => {
    if (Array.isArray(value)) return value.map(unwrapValue);
    if (value && value.__raw) return value.__raw;
    return value;
  };
  const api = {};
  for (const [name, fn] of module.syncMethods) {
    api[name] = (...args) => wrapValue(fn(args.map(unwrapValue)));
  }
  for (const [name, fn] of module.methods) {
    api[name] = async (...args) => wrapValue(await fn(args.map(unwrapValue)));
  }
  for (const [className, cls] of module.classes) {
    const ctor = function (...args) {
      return attachClassInstance(
        cls,
        cls.constructorFn(args.map(unwrapValue)),
        wrapValue,
        unwrapValue
      );
    };
    for (const [name, fn] of cls.staticSyncMethods) {
      ctor[name] = (...args) => wrapValue(fn(args.map(unwrapValue)));
    }
    for (const [name, fn] of cls.staticMethods) {
      ctor[name] = async (...args) => wrapValue(await fn(args.map(unwrapValue)));
    }
    api[className] = ctor;
  }
  return api;
}
test('contact numeric create IDs match key-based reads, field patches preserve siblings and reject stale details', async () => {
  const all = [];
  let lastFields;
  const contact = {
    Attribute: { ATTR_NAME: 4, ATTR_PHONE: 8, ATTR_NOTE: 6, ATTR_CONTACT_EVENT: 0 },
    Event: class {
      static EVENT_BIRTHDAY = 3;
      static CUSTOM_LABEL = 0;
    },
    async addContact(_, entry) {
      all.push({ ...entry, id: 42, key: 'test-key' });
      return 42;
    },
    async queryContacts() {
      return structuredClone(all);
    },
    async updateContact(_, entry, changes) {
      lastFields = changes.attributes;
      all[0] = entry;
    },
    async deleteContact(_, key) {
      assert.equal(key, 'test-key');
      all.length = 0;
    },
  };
  for (const name of [
    'Contact',
    'ContactAttributes',
    'Name',
    'PhoneNumber',
    'Email',
    'Note',
    'Organization',
    'Website',
    'Relation',
    'PostalAddress',
  ])
    contact[name] = class {};
  const contactsBase = compile(
    'expo-contacts/harmony/library/src/main/ets/ContactsModule.ets',
    {
      '@kit.AbilityKit': {},
      '@kit.BasicServicesKit': {},
      '@kit.ContactsKit': { contact },
    },
    { canIUse: () => true }
  );
  const { ContactsNextModule } = compile(
    'expo-contacts/harmony/library/src/main/ets/ContactsNextModule.ets',
    { './ContactsModule': contactsBase }
  );
  const { Contact } = bridgeModule(new ContactsNextModule(context));
  const entry = await Contact.create({
    givenName: 'Test',
    familyName: 'User',
    phones: [{ number: '100' }],
    birthday: { year: 2000, month: 2, day: 29 },
  });
  assert.equal(await entry.getFullName(), 'Test User');
  await entry.setNote('changed');
  assert.deepEqual(lastFields, [6]);
  assert.equal((await entry.getPhones())[0].number, '100');
  const child = await entry.addPhone({ number: '200' });
  const row = (await entry.getPhones()).find((x) => x.id === child);
  await entry.updatePhone({ ...row, number: '201' });
  await assert.rejects(entry.deletePhone(row), /removed/);
  assert.deepEqual(
    (await entry.getPhones()).map((x) => x.number),
    ['100', '201']
  );
  await entry.addDate({ label: 'other', date: { year: 2026, month: 2, day: 28 } });
  assert.equal((await entry.getBirthday()).day, 29);
  await assert.rejects(entry.setBirthday({ year: 2026, month: 2, day: 29 }), {
    code: 'ERR_CONTACT_DATE',
  });
  assert.equal(await entry.getNote(), 'changed');
  await entry.delete();
  assert.equal(all.length, 0);
});
test('Calendar stores relative alarms, translates Sunday and edits only the selected attendee', async () => {
  let event;
  const item = {
    id: 11,
    async getEvents() {
      return event ? [structuredClone(event)] : [];
    },
    async addEvent(row) {
      event = { ...row, id: 22 };
      return 22;
    },
    async updateEvent(row) {
      event = row;
    },
  };
  const cal = {
    CalendarType: { LOCAL: 'local' },
    EventType: { NORMAL: 1 },
    EventFilter: { filterById: (ids) => ids },
    AttendeeRole: { ORGANIZER: 'organizer', PARTICIPANT: 'participant' },
    getCalendarManager: () => ({
      getAllCalendars: async () => [item],
      getCalendar: async () => item,
    }),
  };
  const imports = {
    '@kit.AbilityKit': {},
    '@kit.CalendarKit': { calendarManager: cal },
    '@kit.BasicServicesKit': { deviceInfo: { sdkApiVersion: 24 } },
  };
  const base = 'expo-calendar/harmony/library/src/main/ets/';
  imports['./EventFields'] = compile(base + 'EventFields.ets', imports, { canIUse: () => true });
  imports['./CalendarModule'] = compile(base + 'CalendarModule.ets', imports, { canIUse: () => true });
  const { CalendarNextModule } = compile(base + 'CalendarNextModule.ets', imports, { canIUse: () => true });
  const api = bridgeModule(new CalendarNextModule(context));
  const calendar = new api.ExpoCalendar({ id: '11' });
  const eventRef = await calendar.createEvent({
    title: 'test',
    startDate: '2031-02-02T12:00:00Z',
    alarms: [{ relativeOffset: -15 }],
    recurrenceRule: { frequency: 'weekly', occurrence: 3, daysOfTheWeek: [{ dayOfTheWeek: 1 }] },
  });
  assert.equal(eventRef.calendarId, '11');
  assert.deepEqual(event.reminderTime, [15]);
  assert.deepEqual(event.recurrenceRule.daysOfWeek, [7]);
  assert.equal(eventRef.recurrenceRule.daysOfTheWeek[0].dayOfTheWeek, 1);
  const attendee = await eventRef.createAttendee({ email: 'a@example.invalid', name: 'A' });
  await attendee.update({ status: 'accepted' });
  assert.equal((await eventRef.getAttendees())[0].status, 'accepted');
  await attendee.delete();
  assert.equal((await eventRef.getAttendees()).length, 0);
  await assert.rejects(attendee.delete(), { code: 'ERR_CALENDAR_ATTENDEE' });
  await assert.rejects(eventRef.editInCalendar(), { code: 'ERR_CALENDAR_EDIT_API' });
  await eventRef.update({ alarms: [], recurrenceRule: null });
  assert.deepEqual(event.reminderTime, []);
  assert.equal(event.recurrenceRule, undefined);
});
test('media GPS rationals, album membership, favorite readback and empty query', async () => {
  const row = {
    id: 'a',
    uri: 'file://media/a',
    filename: 'a.jpg',
    mediaType: 'photo',
    width: 120,
    height: 180,
    duration: null,
    creationTime: null,
    modificationTime: null,
    isFavorite: false,
  };
  const members = new Set();
  const baseModule = compile(
    'expo-media-library/harmony/library/src/main/ets/MediaLibraryModule.ets',
    {
      '@kit.AbilityKit': {},
      '@kit.MediaLibraryKit': {},
      '@kit.BasicServicesKit': { deviceInfo: { sdkApiVersion: 26 } },
      '@kit.ImageKit': {},
      '@kit.CoreFileKit': {},
      '@kit.ArkData': {},
    }
  );
  const { MediaLibraryNextModule, ExpoAssetObject } = compile(
    'expo-media-library/harmony/library/src/main/ets/MediaLibraryNextModule.ets',
    { './MediaLibraryModule': baseModule }
  );
  const mod = new MediaLibraryNextModule(context);
  mod.photo = async () => ({ uri: row.id });
  mod.readExif = async () => ({
    GPSLatitude: '10/1, 30/1, 0/1',
    GPSLatitudeRef: 'S',
    GPSLongitude: '120.125',
    GPSLongitudeRef: 'E',
  });
  mod.query = async () => ({ assets: [{ ...row }], hasNextPage: false, endCursor: '1', totalCount: 1 });
  mod.setAssetFavorite = async (id, state) => {
    assert.equal(id, row.id);
    row.isFavorite = state;
  };
  mod.findAlbum = async () => ({ albumUri: 'album', albumName: 'sample', count: 0 });
  mod.membership = async (ids, album, add) => {
    assert.equal(album, 'album');
    if (add) ids.forEach((id) => members.add(id));
    else ids.forEach((id) => members.delete(id));
    return true;
  };
  const { Album, Query } = bridgeModule(mod);
  const api = bridgeModule(mod);
  const item = new api.Asset('a');
  item.__raw.record = { ...row };
  assert.deepEqual({ ...(await item.getLocation()) }, { latitude: -10.5, longitude: 120.125 });
  assert.deepEqual(await item.getShape(), { width: 120, height: 180 });
  await item.setFavorite(true);
  assert.equal(await item.getFavorite(), true);
  const album = await Album.get('sample');
  await album.add(item);
  assert.ok(members.has('a'));
  await album.removeAssets([item]);
  assert.equal(members.size, 0);
  assert.deepEqual(await new Query().limit(0).exe(), []);
  assert.throws(() => new Query().offset(-1), RangeError);
  assert.ok(ExpoAssetObject.fromData(row).id === 'a');
});
test('media membership removeAssets scopes to album members and create resolves copied album URI', async () => {
  const createdUri = 'file://media/Photo/1678/IMG_1_1.png';
  const copiedUri = 'file://media/Photo/1679/IMG_1_2.png';
  const albumUri = 'file://media/PhotoAlbum/29';
  const makeAsset = (uri, photoType = 1, addedSec = 1798623694) => ({
    uri,
    displayName: uri.split('/').pop(),
    photoType,
    get(key) {
      if (key === 'date_added') return addedSec;
      if (key === 'date_added_ms') return addedSec * 1000;
      if (key === 'width') return 160;
      if (key === 'height') return 96;
      return 0;
    },
  });
  const makeResult = (rows) => ({
    getCount: () => rows.length,
    getAllObjects: async () => rows,
    getFirstObject: async () => rows[0],
    getObjectByPosition: async (i) => rows[i],
    close() {},
  });
  const globalAssets = new Map([[createdUri, makeAsset(createdUri)]]);
  const albumAssets = new Map();
  const applied = [];
  const evalPredicates = (list, predicates) => {
    let rows = Array.from(list.values());
    for (const op of predicates.ops) {
      if (op.type === 'eq' && op.field === 'uri') rows = rows.filter((r) => r.uri === op.value);
      if (op.type === 'gte' && op.field === 'date_added') {
        rows = rows.filter((r) => r.get('date_added') >= op.value);
      }
    }
    return rows;
  };
  const fakeAlbum = {
    albumUri,
    albumName: 'Album',
    count: 0,
    async getAssets(options) {
      return makeResult(evalPredicates(albumAssets, options.predicates));
    },
  };
  const fakeHelper = {
    async getAlbums(type) {
      return makeResult(type === 0 ? [fakeAlbum] : []);
    },
    async getAssets(options) {
      return makeResult(evalPredicates(globalAssets, options.predicates));
    },
    async applyChanges(req) {
      applied.push({ kind: req.kind, uris: req.rows.map((r) => r.uri) });
      if (req.kind === 'add') {
        const copy = makeAsset(copiedUri, 1, 1798623694);
        globalAssets.set(copiedUri, copy);
        albumAssets.set(copiedUri, copy);
      } else if (req.kind === 'remove') {
        for (const r of req.rows) {
          albumAssets.delete(r.uri);
          globalAssets.delete(r.uri);
        }
      }
    },
    async release() {},
  };
  class FakePredicates {
    constructor() {
      this.ops = [];
    }
    equalTo(field, value) {
      this.ops.push({ type: 'eq', field, value });
      return this;
    }
    greaterThanOrEqualTo(field, value) {
      this.ops.push({ type: 'gte', field, value });
      return this;
    }
    orderByDesc() {
      return this;
    }
    orderByAsc() {
      return this;
    }
  }
  class FakeAlbumChangeRequest {
    constructor(album) {
      this.album = album;
      this.kind = '';
      this.rows = [];
    }
    addAssets(rows) {
      this.kind = 'add';
      this.rows = rows;
    }
    removeAssets(rows) {
      this.kind = 'remove';
      this.rows = rows;
    }
  }
  const photos = {
    AlbumType: { USER: 0, SYSTEM: 1024 },
    AlbumSubtype: { USER_GENERIC: 1, ANY: 0 },
    PhotoType: { IMAGE: 1, VIDEO: 2 },
    PhotoKeys: {
      URI: 'uri',
      PHOTO_TYPE: 'media_type',
      WIDTH: 'width',
      HEIGHT: 'height',
      DURATION: 'duration',
      DATE_ADDED: 'date_added',
      DATE_MODIFIED: 'date_modified',
      DATE_ADDED_MS: 'date_added_ms',
      DATE_MODIFIED_MS: 'date_modified_ms',
      FAVORITE: 'is_favorite',
    },
    MediaAlbumChangeRequest: FakeAlbumChangeRequest,
    getPhotoAccessHelper: () => fakeHelper,
  };
  const baseModule = compile(
    'expo-media-library/harmony/library/src/main/ets/MediaLibraryModule.ets',
    {
      '@kit.AbilityKit': {},
      '@kit.MediaLibraryKit': { photoAccessHelper: photos },
      '@kit.BasicServicesKit': { deviceInfo: { sdkApiVersion: 26 } },
      '@kit.ImageKit': {},
      '@kit.CoreFileKit': {},
      '@kit.ArkData': { dataSharePredicates: { DataSharePredicates: FakePredicates } },
    }
  );
  const { MediaLibraryNextModule } = compile(
    'expo-media-library/harmony/library/src/main/ets/MediaLibraryNextModule.ets',
    { './MediaLibraryModule': baseModule }
  );

  const legacyMod = new baseModule.MediaLibraryModule(context);
  legacyMod.save = async () => createdUri;
  legacyMod.resolveImageSize = async () => {};
  const legacyApi = bridgeModule(legacyMod);

  // Removing an asset that does NOT belong to albumUri must NOT call applyChanges.
  assert.equal(await legacyApi.removeAssetsFromAlbumAsync([createdUri], albumUri), true);
  assert.equal(applied.length, 0);
  assert.equal(globalAssets.has(createdUri), true);

  // Legacy createAssetAsync(uri, albumId) must resolve to the copied album asset URI.
  const legacyCreated = await legacyApi.createAssetAsync('file:///sample.png', albumUri);
  assert.equal(legacyCreated.id, copiedUri);
  assert.equal(applied.length, 1);
  assert.deepEqual(applied[0], { kind: 'add', uris: [createdUri] });

  // Removing an actual album member must pass only the member URI to removeAssets.
  assert.equal(await legacyApi.removeAssetsFromAlbumAsync([copiedUri], albumUri), true);
  assert.equal(applied.length, 2);
  assert.deepEqual(applied[1], { kind: 'remove', uris: [copiedUri] });
  assert.equal(albumAssets.size, 0);

  // Next Asset.create(uri, album) must also resolve to the copied album asset URI.
  const nextMod = new MediaLibraryNextModule(context);
  nextMod.save = async () => createdUri;
  nextMod.resolveImageSize = async () => {};
  const nextApi = bridgeModule(nextMod);
  const nextAlbum = new nextApi.Album(albumUri);
  const nextCreated = await nextApi.Asset.create('file:///sample.png', nextAlbum);
  assert.equal(nextCreated.id, copiedUri);
});
test('one media session owns controls and its background task is stopped on player takeover', async () => {
  const commands = [],
    stopped = [],
    sessions = [];
  const avSession = {
    PlaybackState: { PLAYBACK_STATE_PLAY: 2, PLAYBACK_STATE_PAUSE: 3 },
    async createAVSession() {
      const callbacks = {};
      const session = {
        callbacks,
        on: (name, fn) => {
          callbacks[name] = fn;
        },
        off: (name) => {
          delete callbacks[name];
        },
        activate: async () => {},
        deactivate: async () => {},
        destroy: async () => {
          session.dead = true;
        },
        setAVMetadata: async (info) => {
          session.info = info;
        },
        setAVPlaybackState: async (state) => {
          session.state = state;
        },
      };
      sessions.push(session);
      return session;
    },
  };
  const background = {
    ContinuousTaskRequest: class {},
    BackgroundTaskMode: {},
    BackgroundTaskSubmode: {},
    startBackgroundRunning: async () => ({ continuousTaskId: 42 }),
    stopBackgroundRunning: async (_, id) => stopped.push(id),
  };
  const { PlaybackSession } = compile(
    'expo-modules-core/harmony/library/src/main/ets/PlaybackSession.ets',
    {
      '@kit.AVSessionKit': { avSession },
      '@kit.AbilityKit': {
        wantAgent: { OperationType: {}, WantAgentFlags: {}, getWantAgent: async () => ({}) },
      },
      '@kit.BackgroundTasksKit': { backgroundTaskManager: background },
    }
  );
  const audio = new PlaybackSession(context, false, (...args) => commands.push(args));
  const video = new PlaybackSession(context, true, () => {});
  audio.update(true, 4, 61);
  await audio.configure(1, true, true, { title: 'one' }, { showSeekForward: true });
  sessions[0].callbacks.fastForward(5000);
  assert.deepEqual(commands, [['seek', 9]]);
  await video.configure(2, true, false, { title: 'two' }, {});
  assert.equal(sessions[0].dead, true);
  assert.deepEqual(stopped, [42]);
  assert.equal(sessions[1].info.title, 'two');
  sessions[0].callbacks.play();
  assert.equal(commands.length, 1);
  audio.close();
  await video.configure(2, false, false, {}, {});
  assert.equal(sessions[1].dead, true);
});

test('motion estimate requires sustained steps and resets after suspension', () => {
  const events = [];
  let now = 500;
  let sample;
  const sensor = {
    SensorId: { PEDOMETER_DETECTION: 1 },
    on: (_key, fn) => {
      sample = fn;
    },
    off: () => {
      sample = undefined;
    },
  };
  const lifecycle = { on() {}, off() {} };
  const { MotionWatch } = compile(
    'expo-location/harmony/library/src/main/ets/MotionWatch.ets',
    { '@kit.MultimodalAwarenessKit': { stationary: {} }, '@kit.SensorServiceKit': { sensor } },
    { Date: { now: () => now }, canIUse: () => false }
  );
  const watcher = new MotionWatch(
    {
      ability: { getApplicationContext: () => lifecycle },
      emit: (_type, value) => events.push(value.activity.activities),
      sendModuleEvent(mod, evt, value) {
        this.emit('expo:' + mod + ':' + evt, value);
      },
    },
    17
  );
  watcher.start();
  try {
    for (let i = 0; i < 8; i++) {
      sample({ scalar: 1 });
      now += 320;
    }
    assert.equal(events.at(-1).walking.detected, true);
    sample({ scalar: 1 });
    assert.equal(events.at(-1).running.detected, true);
    assert.equal(events.at(-1).running.confidence, 0);
    watcher.onApplicationBackground();
    assert.equal(sample, undefined);
    watcher.onApplicationForeground();
    now += 320;
    sample({ scalar: 1 });
    assert.equal(events.at(-1).running.detected, false);
    assert.equal(events.at(-1).cycling.detected, false);
  } finally {
    watcher.stop();
  }
  assert.equal(sample, undefined);
});
