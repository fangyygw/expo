import { http } from '@kit.NetworkKit';
import { util } from '@kit.ArkTS';
import { preferences } from '@kit.ArkData';
import { fileIo as fs } from '@kit.CoreFileKit';
import { ExpoError } from '@expo-rnoh/expo-modules-core';
import { UpdateManifest } from '@expo-rnoh/expo-manifests';
import { JsonDictionary } from '@expo-rnoh/expo-json-utils';
import { ExpoHeaders } from '@expo-rnoh/expo-structured-headers';
import { UpdateResponse, UpdateState } from '@expo-rnoh/expo-updates-interface';
import { decode, ensureEndpoint, SignedUpdate, UpdateStore } from './UpdateStore';
import { verifyAsset, verifyManifest } from './UpdateSignature';

import { Payload, signedPart } from './Multipart';

function validateHeaders(headers: Record<string, string>): void {
  for (const name of Object.keys(headers)) {
    const value = headers[name];
    if (!new RegExp('^[A-Za-z0-9_-]+$').test(name) || name.startsWith('_') ||
        typeof value !== 'string' || !new RegExp('^[\\x20-\\x7e]*$').test(value) ||
        ['constructor', 'prototype', 'host', 'content-length', 'transfer-encoding', 'connection']
          .includes(name.toLowerCase())) {
      throw new ExpoError('ERR_UPDATES_HEADERS', 'Invalid request header');
    }
  }
}

export function normalizeHeaders(raw: Record<string, string>): Record<string, string> {
  validateHeaders(raw);
  const result: Record<string, string> = {};
  for (const key of Object.keys(raw)) {
    result[key.toLowerCase()] = raw[key];
  }
  return result;
}

async function get(url: string, headers: Record<string, string>, limit: number, manifest: boolean = false): Promise<Payload> {
  ensureEndpoint(url);
  const client = http.createHttp();
  try {
    const response = await client.request(url, {
      method: http.RequestMethod.GET,
      header: headers,
      usingCache: false,
      connectTimeout: 15000,
      readTimeout: 35000,
      maxLimit: limit,
      maxRedirects: 0,
      expectDataType: http.HttpDataType.ARRAY_BUFFER
    });
    if (response.responseCode === 204) {
      return { bytes: new Uint8Array(0), signature: '' };
    }
    if (response.responseCode !== 200 || !(response.result instanceof ArrayBuffer)) {
      throw new ExpoError('ERR_UPDATES_HTTP', 'Unexpected response status ' + String(response.responseCode));
    }
    const bytes = new Uint8Array(response.result);
    if (!bytes.length || bytes.length > limit) {
      throw new ExpoError('ERR_UPDATES_HTTP', 'Invalid response size');
    }
    const fields = response.header as Record<string, string>;
    let signature = '';
    let contentType = '';
    for (const name of Object.keys(fields)) {
      if (name.toLowerCase() === 'content-type') contentType = fields[name];
      if (name.toLowerCase() === 'expo-signature') {
        signature = fields[name];
      }
    }
    if (manifest && contentType.split(';')[0].trim().toLowerCase() === 'multipart/mixed') {
      return signedPart(bytes, contentType);
    }
    return { bytes: bytes, signature: signature };
  } finally {
    client.destroy();
  }
}

export class UpdateRequests {
  private readonly store: UpdateStore;
  private readonly extra: preferences.Preferences;
  private readonly state: UpdateState;
  private readonly changed: () => void;

  constructor(store: UpdateStore, extra: preferences.Preferences, state: UpdateState, changed: () => void) {
    this.store = store;
    this.extra = extra;
    this.state = state;
    this.changed = changed;
  }

  private async request(): Promise<SignedUpdate | null> {
    const policy = this.store.policy;
    const config = this.store.override;
    const options = policy.options;
    const headers = normalizeHeaders(config ? (config.requestHeaders ?? {}) :
      (this.store.headerOverride ?? options.requestHeaders ?? {}));
    headers['accept'] = 'multipart/mixed, application/expo+json, application/json';
    headers['expo-platform'] = 'harmony';
    headers['expo-runtime-version'] = policy.runtime;
    headers['expo-protocol-version'] = '1';
    headers['expo-expect-signature'] = ExpoHeaders.serialize({ 'keyid': policy.key, 'alg': 'rsa-v1_5-sha256' });
    const params = normalizeHeaders(this.extra.getAllSync() as Record<string, string>);
    if (Object.keys(params).length) {
      headers['expo-extra-params'] = ExpoHeaders.serialize(params);
    }
    if (this.store.current) {
      headers['expo-current-update-id'] = this.store.current.id;
    }
    validateHeaders(headers);
    const response = await get(config?.updateUrl ?? options.url ?? '', headers, 1024 * 1024, true);
    if (!response.bytes.length) {
      return null;
    }
    await verifyManifest(policy.certificate, policy.key, response.bytes, response.signature);
    return { body: decode(response.bytes), signature: response.signature };
  }

  private async fetchAssets(manifest: UpdateManifest, signed: SignedUpdate): Promise<void> {
    const dir = this.store.stageDirectory();
    const assets = manifest.assets.concat([manifest.launchAsset]);
    let count = 0;
    let remaining = 128 * 1024 * 1024;
    try {
      for (const asset of assets) {
        if (remaining <= 0) {
          throw new ExpoError('ERR_UPDATES_SIZE', 'Assets exceed the size limit');
        }
        // Do not send manifest request headers to asset hosts.
        const limit = Math.min(remaining, 50 * 1024 * 1024);
        let bytes = await this.store.reusableAsset(asset,limit);
        if (!bytes) {
          const response = await get(asset.url, {}, limit);
          await verifyAsset(response.bytes, asset.hash);
          bytes = response.bytes;
        }
        this.store.storeAsset(dir, asset, bytes);
        remaining -= bytes.length;
        this.state.downloadProgress = ++count / assets.length;
        this.changed();
      }
      this.store.commitDownload(dir, signed);
    } catch (error) {
      try {
        fs.rmdirSync(dir);
      } catch (ignored) {
        console.warn('Unable to remove incomplete update');
      }
      throw error as Error;
    }
  }

  private reason(manifest: UpdateManifest): string {
    const store = this.store;
    if (store.cursor.failed) {
      try {
        if (store.manifest(store.cursor.failed).id === manifest.id) {
          return 'updatePreviouslyFailed';
        }
      } catch (error) {
        store.cursor.failed = '';
      }
    }
    const stamp = Date.parse(manifest.createdAt);
    if ((store.current && (store.current.id === manifest.id || stamp <= Date.parse(store.current.createdAt))) ||
        stamp <= store.cursor.rollbackTime) {
      return 'updateRejectedBySelectionPolicy';
    }
    if (store.cursor.pending && stamp < Date.parse(store.manifest(store.cursor.pending).createdAt)) {
      return 'updateRejectedBySelectionPolicy';
    }
    return '';
  }

  public async perform(download: boolean): Promise<UpdateResponse> {
    this.store.ensureEnabled();
    const state = this.state;
    if (state.isDownloading || state.isChecking || state.isRestarting) {
      throw new ExpoError('ERR_UPDATES_BUSY', 'An update operation is already in progress');
    }
    state.isChecking = !download;
    state.isDownloading = download;
    state.latestManifestString = undefined;
    state.isUpdateAvailable = false;
    if (download) {
      state.downloadProgress = 0;
      state.downloadError = undefined;
    } else {
      state.checkError = undefined;
    }
    this.changed();
    try {
      const signed = await this.request();
      if (!signed) {
        return new UpdateResponse(download, false, 'noUpdateAvailableOnServer');
      }
      const data = JsonDictionary.parse(signed.body);
      const directive = data.optionalString('type');
      if (directive === 'noUpdateAvailable') {
        return new UpdateResponse(download, false, 'noUpdateAvailableOnServer');
      }
      if (directive === 'rollBackToEmbedded') {
        return this.rollback(data, download);
      }
      const policy = this.store.policy;
      const manifest = new UpdateManifest(signed.body, policy.runtime, policy.project);
      const reason = this.reason(manifest);
      if (reason) {
        return new UpdateResponse(download, false, reason);
      }
      state.isUpdateAvailable = true;
      state.latestManifestString = signed.body;
      state.rollback = undefined;
      if (download) {
        await this.fetchAssets(manifest, signed);
        state.downloadedManifestString = signed.body;
        state.isUpdatePending = true;
        this.store.log('Verified update stored for next launch');
      }
      const result = new UpdateResponse(download, true);
      result.manifestString = signed.body;
      return result;
    } catch (reason) {
      const error = reason as Error;
      const code = error instanceof ExpoError ? error.code : 'ERR_UPDATES_REQUEST';
      const message = 'Update request failed: ' + code;
      this.store.log(message, code === 'ERR_UPDATES_SIGNATURE' ? 'UpdateHasInvalidSignature' : 'UpdateFailedToLoad',
        'error');
      if (download) {
        state.downloadError = { message: message, code: code };
      } else {
        state.checkError = { message: message, code: code };
      }
      throw new ExpoError(code, message);
    } finally {
      state.lastCheckForUpdateTimeString = new Date().toISOString();
      state.isChecking = false;
      state.isDownloading = false;
      this.changed();
    }
  }

  private rollback(data: JsonDictionary, download: boolean): UpdateResponse {
    const commitTime = data.dictionary('parameters').string('commitTime');
    const stamp = Date.parse(commitTime);
    const cursor = this.store.cursor;
    const latest = cursor.pending ? this.store.manifest(cursor.pending) : this.store.current;
    if (!latest || !Number.isFinite(stamp) || stamp <= Date.parse(latest.createdAt) ||
        stamp <= cursor.rollbackTime) {
      return new UpdateResponse(download, false, 'rollbackRejectedBySelectionPolicy');
    }
    this.state.rollback = { commitTime: commitTime };
    this.state.isUpdateAvailable = true;
    if (download) {
      cursor.rollbackTime = stamp;
      cursor.current = '';
      cursor.pending = '';
      cursor.trial = '';
      this.store.save();
      this.state.downloadedManifestString = undefined;
      this.state.isUpdatePending = true;
      this.store.log('Signed rollback scheduled for next launch');
    }
    const response = new UpdateResponse(download, false);
    response.isRollBackToEmbedded = true;
    return response;
  }
}
