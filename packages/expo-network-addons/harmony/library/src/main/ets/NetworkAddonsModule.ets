import { http } from '@kit.NetworkKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class ResponseInfo {
  public status: number = 0;
  public encoding: string = '';
  public size: number = 0;
}

// Explicit probe for the content negotiation performed by the platform client.
export class NetworkAddonsModule extends ExpoModule {
  public name: string = 'ExpoNetworkAddons';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('inspectEncodingAsync', async (args: Object[]): Promise<ResponseInfo> => {
      const url = args[0] as string;
      if (!/^https:\/\//i.test(url)) throw new ExpoError('ERR_NETWORK_URL', 'An HTTPS URL is required');
      const request = http.createHttp();
      try {
        const headers: Record<string, string> = { 'Accept-Encoding': 'br, gzip, deflate' };
        const response = await request.request(url, {
          method: http.RequestMethod.GET, header: headers, expectDataType: http.HttpDataType.ARRAY_BUFFER,
          connectTimeout: 8000, readTimeout: 15000, usingCache: false
        });
        const info = new ResponseInfo();
        info.status = response.responseCode;
        info.size = (response.result as ArrayBuffer).byteLength;
        const responseHeaders = response.header as Record<string,string>;
        for(const key of Object.keys(responseHeaders)) {
          if (key.toLowerCase() === 'content-encoding') info.encoding = responseHeaders[key];
        }
        return info;
      } finally {
        request.destroy();
      }
    });
  }
}
