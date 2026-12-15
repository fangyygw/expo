import { requireOptionalNativeModule } from 'expo-modules-core';
import { AppState, Linking } from 'react-native';

import {
  type RedirectEvent,
  type WebBrowserAuthSessionResult,
  type WebBrowserResult,
  WebBrowserResultType,
} from './WebBrowser.types';

type Subscription = { remove(): void };
type ExpoLinking = {
  addListener(
    name: 'onURLReceived',
    listener: (payload: RedirectEvent | string) => void
  ): Subscription;
};

// A foreground event and the URL from onNewWant arrive via separate bridges.
// Give the URL a chance to arrive before treating a manual return as dismissal.
const FOREGROUND_GRACE_MS = 500;
let dismiss: (() => void) | undefined;

function matchesRedirect(url: string, target: string): boolean {
  if (!url.startsWith(target)) return false;
  const suffix = url.slice(target.length);
  if (!suffix || suffix.startsWith('#')) return true;
  if (target.includes('#')) return false;
  if (target.endsWith('?') || (target.includes('?') && target.endsWith('&'))) return true;
  return suffix.startsWith(target.includes('?') ? '&' : '?');
}

export function dismissHarmonyAuthSession(): void {
  // The foreground ability cannot close another app's browser. End only our wait.
  dismiss?.();
}

export async function openHarmonyAuthSession(
  returnUrl: string | null | undefined,
  open: () => Promise<WebBrowserResult>
): Promise<WebBrowserAuthSessionResult> {
  if (dismiss) throw new Error('WebBrowser is already open, only one can be open at a time');

  const subscriptions: Subscription[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let leftApp = false;
  try {
    return await new Promise<WebBrowserAuthSessionResult>((resolve, reject) => {
      const close = () => resolve({ type: WebBrowserResultType.DISMISS });
      dismiss = close;
      if (returnUrl) {
        const onUrl = (event: RedirectEvent | string) => {
          const url = typeof event === 'string' ? event : event?.url;
          if (typeof url === 'string' && matchesRedirect(url, returnUrl)) {
            resolve({ type: 'success', url });
          }
        };
        // ExpoAbility forwards custom schemes through ExpoLinking. Also support
        // hosts that deliver deep links through the standard RNOH event.
        const linking = requireOptionalNativeModule<ExpoLinking>('ExpoLinking');
        if (linking) subscriptions.push(linking.addListener('onURLReceived', onUrl));
        subscriptions.push(Linking.addEventListener('url', onUrl));
      }
      subscriptions.push(
        AppState.addEventListener('change', (state) => {
          if (state === 'background' || state === 'inactive') {
            leftApp = true;
            clearTimeout(timer);
          } else if (state === 'active' && leftApp) {
            leftApp = false;
            timer = setTimeout(close, returnUrl ? FOREGROUND_GRACE_MS : 0);
          }
        })
      );
      // Register all listeners before openLink, including for immediate redirects.
      open().then((result) => {
        if (result.type !== WebBrowserResultType.OPENED) resolve(result);
      }, reject);
    });
  } finally {
    dismiss = undefined;
    clearTimeout(timer);
    for (const subscription of subscriptions) subscription.remove();
  }
}
