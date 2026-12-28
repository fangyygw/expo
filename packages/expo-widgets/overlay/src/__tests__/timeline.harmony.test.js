const mockNative = {
  addListener: jest.fn(),
  emit: jest.fn(),
  readTimeline: () => '[]',
  takePendingInteractions: jest.fn(() => []),
  storeTimeline: jest.fn(),
  reloadWidget: jest.fn(),
  Widget: class {
    constructor(name) {
      this._widgetName = name;
    }
    readTimeline() {
      return mockNative.readTimeline(this._widgetName);
    }
    storeTimeline(payload) {
      return mockNative.storeTimeline(this._widgetName, payload);
    }
    reload() {
      return mockNative.reloadWidget(this._widgetName);
    }
  },
  LiveActivityFactory: class {
    start() {
      throw new Error('unsupported');
    }
    getInstances() {
      return [];
    }
  },
};
jest.mock('expo-modules-core', () => ({ requireNativeModule: () => mockNative }));
jest.mock('react-native', () => ({ AppState: { addEventListener: jest.fn() } }));
jest.mock('../widgetRuntime', () => ({
  classifyLayout: (source) => ({ kind: 'component', source }),
  reviveWidgetFunction: (source) => source,
  environmentFor: (_, family, scheme) => ({ family, scheme }),
  renderWidgetTree: (render, props, environment) => render(props, environment),
}));

it('renders family and appearance variants, preserves scheduled entries on a press and rejects invalid dates', () => {
  jest.useFakeTimers();
  global.__DEV__ = false;
  try {
    const { Widget } = require('../ExpoWidgets.harmony').default;
    const counter = new Widget('counter', ({ count }, { family, scheme }) => ({
      type: 'TextView',
      props: {
        children: [
          [family, scheme, count].join('/'),
          {
            type: 'Button',
            props: { children: [], target: 'add', onButtonPress: () => ({ count: count + 1 }) },
          },
        ],
      },
    }));
    const future = { timestamp: Date.now() + 60000, props: { count: 20 } };
    counter.updateTimeline([future, { timestamp: Date.now() - 10, props: { count: 5 } }]);
    mockNative.takePendingInteractions.mockReturnValueOnce([{ source: 'counter', target: 'add' }]);
    const [, receive] = mockNative.addListener.mock.calls.find(
      ([key]) => key === 'onExpoWidgetQueueChanged'
    );
    receive();
    expect(mockNative.takePendingInteractions).toHaveBeenCalledWith(['counter']);
    const entries = JSON.parse(mockNative.storeTimeline.mock.calls[1][1]);
    expect(entries).toHaveLength(2);
    expect(Object.keys(entries[0].variants)).toHaveLength(6);
    expect(entries[0].variants['systemSmall-dark'].title).toBe('systemSmall/dark/6');
    expect(entries[1]).toMatchObject(future);
    expect(() => counter.updateTimeline([{ timestamp: NaN, props: {} }])).toThrow(TypeError);
    expect(mockNative.storeTimeline).toHaveBeenCalledTimes(2);
  } finally {
    jest.clearAllTimers();
    jest.useRealTimers();
    delete global.__DEV__;
  }
});
