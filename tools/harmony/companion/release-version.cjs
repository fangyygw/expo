// The package manifest is the source of truth for both npm and the HAR.
function npmVersion(version) {
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+-oh\.[1-9]\d*$/.test(version))
    throw Error('Invalid native SDK version: ' + version);
  return version;
}

function upstreamVersion(version) {
  return npmVersion(version).split('-oh.')[0];
}

module.exports = { npmVersion, upstreamVersion };
