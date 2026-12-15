// Internal flag shared by the run worker and the native host generator.
function metroPort(args) {
  const flags = args.filter((arg) => arg.startsWith('--metro-port='));
  if (!flags.length) return null;
  const value = flags[0].slice('--metro-port='.length);
  if (flags.length > 1 || !/^[1-9]\d{0,4}$/.test(value) || Number(value) > 65535) {
    throw new Error('Invalid HarmonyOS Metro port');
  }
  return Number(value);
}

function reverseMetroPort(hdc, target, port) {
  const endpoint = 'tcp:' + port;
  const list = hdc('-t', target, 'fport', 'ls');
  for (const line of list.split(/\r?\n/)) {
    const [device, remote, local, direction] = line.trim().split(/\s+/);
    if (target !== device || direction !== '[Reverse]' || remote !== endpoint) continue;
    if (local === endpoint) return;
    throw new Error('Device port ' + port + ' is in use. Select another port with --port.');
  }
  const result = hdc('-t', target, 'rport', endpoint, endpoint);
  if (!/result:\s*OK|\[Success\]/i.test(result)) {
    throw new Error('Cannot forward Metro over USB: ' + result);
  }
}

module.exports = { metroPort, reverseMetroPort };
