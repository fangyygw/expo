export function releaseTestKey(key: object) {
  if ('release' in key && typeof key.release === 'function') {
    key.release();
  }
}
