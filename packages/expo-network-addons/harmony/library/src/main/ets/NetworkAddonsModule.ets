import { BusinessError } from '@kit.BasicServicesKit';
import { http } from '@kit.NetworkKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

class ResponseInfo {
  public status: number = 0;
  public encoding: string = '';
  public size: number = 0;
}

const HTTPS_URL_PATTERN = new RegExp('^https://', 'i');

// Explicit probe for the content negotiation performed by the platform client.
export class NetworkAddonsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNetworkAddons');
      AsyncFunction('inspectEncodingAsync', async (args: Object[]): Promise<ResponseInfo> => {
        const rawUrl: Object | undefined = args.length > 0 ? args[0] : undefined;
        if (typeof rawUrl !== 'string') {
          throw new ExpoError('ERR_NETWORK_URL', 'An HTTPS URL is required');
        }
        const url: string = rawUrl.trim();
        if (!HTTPS_URL_PATTERN.test(url)) {
          throw new ExpoError('ERR_NETWORK_URL', 'An HTTPS URL is required');
        }

        const request = http.createHttp();
        try {
          const headers: Record<string, string> = { 'Accept-Encoding': 'br, gzip, deflate' };
          const options: http.HttpRequestOptions = {
            method: http.RequestMethod.GET,
            header: headers,
            expectDataType: http.HttpDataType.ARRAY_BUFFER,
            connectTimeout: 8000,
            readTimeout: 15000,
            usingCache: false,
          };
          const response = await request.request(url, options);
          const info = new ResponseInfo();
          info.status = response.responseCode;
          if (response.result instanceof ArrayBuffer) {
            info.size = response.result.byteLength;
          } else if (typeof response.result === 'string') {
            info.size = response.result.length;
          }
          if (response.header && typeof response.header === 'object') {
            const responseHeaders = response.header as Record<string, Object>;
            const entries = Object.entries(responseHeaders);
            for (let i = 0; i < entries.length; i++) {
              const entry = entries[i];
              const key = entry[0];
              const val = entry[1];
              if (key.toLowerCase() === 'content-encoding' && val !== undefined && val !== null) {
                info.encoding = String(val);
              }
            }
          }
          return info;
        } catch (error) {
          if (error instanceof ExpoError) {
            throw error;
          }
          const err = error as BusinessError;
          const message = err && err.message ? err.message : String(error);
          throw new ExpoError('ERR_NETWORK_REQUEST', 'Network request failed: ' + message);
        } finally {
          request.destroy();
        }
      });
    });
  }
}
