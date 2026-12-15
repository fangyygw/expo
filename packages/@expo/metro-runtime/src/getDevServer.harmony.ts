import { NativeModules } from 'react-native';

// RNOH exposes the loaded bundle URL through SourceCode. Local rawfiles are
// packaged with the HAP and must not be treated as a running Metro server.
export default function getDevServer() {
  const source = NativeModules.SourceCode;
  const scriptURL = source?.getConstants?.()?.scriptURL ?? source?.scriptURL;
  if (typeof scriptURL === 'string' && /^https?:\/\//i.test(scriptURL)) {
    try {
      const url = new URL(scriptURL);
      return { bundleLoadedFromServer: true, fullBundleUrl: scriptURL, url: url.origin + '/' };
    } catch {
      // Malformed source URLs have no usable Metro origin.
    }
  }
  return { bundleLoadedFromServer: false, fullBundleUrl: '', url: '' };
}
