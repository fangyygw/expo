import { util } from '@kit.ArkTS';
import { cert } from '@kit.DeviceCertificateKit';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { ExpoHeaders } from '@expo-rnoh/expo-structured-headers';
import { ExpoError } from '@expo-rnoh/expo-modules-core';

export async function verifyManifest(pem: Uint8Array, key: string, data: Uint8Array, header: string): Promise<void> {
  const fields = ExpoHeaders.parse(header);
  const alg = fields['alg'] ?? 'rsa-v1_5-sha256';
  if (alg !== 'rsa-v1_5-sha256' || (fields['keyid'] ?? 'root') !== key || !fields['sig']) {
    throw new ExpoError('ERR_UPDATES_SIGNATURE', 'Invalid Expo signature metadata');
  }
  const certificate = await cert.createX509Cert({
    data: pem, encodingFormat: cert.EncodingFormat.FORMAT_PEM
  });
  const utc = new Date().toISOString().replace(new RegExp('[-:T]', 'g'), '');
  certificate.checkValidityWithDate(utc.substring(2, 14) + 'Z');
  const verifier = cryptoFramework.createVerify('RSA2048|PKCS1|SHA256');
  await verifier.init(certificate.getPublicKey());
  const signature = new util.Base64Helper().decodeSync(fields['sig']);
  if (!(await verifier.verify({ data: data }, { data: signature }))) {
    throw new ExpoError('ERR_UPDATES_SIGNATURE', 'Untrusted update manifest');
  }
}

export async function verifyAsset(data: Uint8Array, hash: string): Promise<void> {
  const md = cryptoFramework.createMd('SHA256');
  await md.update({ data: data });
  const encoded = new util.Base64Helper().encodeToStringSync((await md.digest()).data);
  const actual = encoded.split('/').join('_').split('+').join('-').substring(0, 43);
  if (data.length === 0 || actual !== hash.substring(0, 43)) {
    throw new ExpoError('ERR_UPDATES_HASH', 'Update asset did not match its signed digest');
  }
}
