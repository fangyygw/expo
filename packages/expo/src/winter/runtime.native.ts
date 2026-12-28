// This file configures the runtime environment to increase compatibility with WinterCG.
// https://wintercg.org/

// WARN(@kitten): We must ensure that the core react-native globals are initialized before ours
// Otherwise we're relying on `getModulesRunBeforeMainModule` which is unstable or can be missing
import 'react-native/Libraries/Core/InitializeCore';

import '../../types';

import { installAbortSignalPatch } from './AbortSignal';
import { installFormDataPatch } from './FormData';
import { installGlobal as install } from './installGlobal';

// https://encoding.spec.whatwg.org/#textdecoder
install('TextDecoder', () => require('./TextDecoder').TextDecoder);
// https://encoding.spec.whatwg.org/#interface-textdecoderstream
install('TextDecoderStream', () => require('./TextDecoderStream').TextDecoderStream);
// https://encoding.spec.whatwg.org/#interface-textencoderstream
install('TextEncoderStream', () => require('./TextDecoderStream').TextEncoderStream);
// https://url.spec.whatwg.org/#url
install('URL', () => require('./url').URL);
// https://url.spec.whatwg.org/#urlsearchparams
install('URLSearchParams', () => require('./url').URLSearchParams);
// https://webidl.spec.whatwg.org/#idl-DOMException
install('DOMException', () => require('./DOMException').DOMException);
// https://streams.spec.whatwg.org/#rs
// ReadableStream is injected by Metro as a global

install('__ExpoImportMetaRegistry', () => require('./ImportMetaRegistry').ImportMetaRegistry);

// https://html.spec.whatwg.org/multipage/structured-data.html#structuredclone
install('structuredClone', () => require('@ungap/structured-clone').default);

installFormDataPatch(FormData);
installAbortSignalPatch(AbortSignal);

// Polyfill async iterator symbol for Hermes.
// @ts-expect-error: readonly property only applies when the engine supports it
Symbol.asyncIterator ??= Symbol.for('Symbol.asyncIterator');

const useRnFetch =
  process.env.EXPO_OS === 'harmony' ||
  process.env.EXPO_PUBLIC_USE_RN_FETCH === '1' || process.env.EXPO_PUBLIC_USE_RN_FETCH === 'true';

if (!useRnFetch) {
  // Reading `Headers` triggers RN's polyfill chain, which also installs
  // `Request` and `Response`. Must run before we replace `fetch` below.
  if (!globalThis.Headers) {
    throw new Error(
      "expo/fetch expected `globalThis.Headers` to be installed by React Native's fetch polyfill."
    );
  }
  install('fetch', () => require('./fetch').fetch);
}

if (process.env.EXPO_OS === 'harmony') {
  const needsDateLocaleFallback = (sample: unknown): boolean =>
    typeof sample !== 'string' || !/\d/.test(sample) || sample.includes('\0');
  const pad2 = (value: number): string => (value < 10 ? '0' + value : String(value));
  const formatDate = (date: Date): string =>
    `${date.getFullYear()}/${pad2(date.getMonth() + 1)}/${pad2(date.getDate())}`;
  const formatTime = (date: Date): string =>
    `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
  const ensureDate = (value: unknown): Date => {
    if (!(value instanceof Date)) {
      throw new TypeError('this is not a Date object');
    }
    return value;
  };
  const define = (
    key: 'toLocaleTimeString' | 'toLocaleDateString' | 'toLocaleString',
    fn: (this: Date) => string
  ) => {
    Object.defineProperty(Date.prototype, key, {
      value: fn,
      writable: true,
      configurable: true,
      enumerable: false,
    });
  };
  const probe = new Date(0);
  if (needsDateLocaleFallback(probe.toLocaleTimeString())) {
    define('toLocaleTimeString', function toLocaleTimeString(this: Date): string {
      const date = ensureDate(this);
      return Number.isNaN(date.getTime()) ? 'Invalid Date' : formatTime(date);
    });
  }
  if (needsDateLocaleFallback(probe.toLocaleDateString())) {
    define('toLocaleDateString', function toLocaleDateString(this: Date): string {
      const date = ensureDate(this);
      return Number.isNaN(date.getTime()) ? 'Invalid Date' : formatDate(date);
    });
  }
  if (needsDateLocaleFallback(probe.toLocaleString())) {
    define('toLocaleString', function toLocaleString(this: Date): string {
      const date = ensureDate(this);
      return Number.isNaN(date.getTime())
        ? 'Invalid Date'
        : `${formatDate(date)} ${formatTime(date)}`;
    });
  }
}
