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

function hasReversePort(list, target, endpoint) {
  for (const line of list.split(/\r?\n/)) {
    const [device, remote, local, direction] = line.trim().split(/\s+/);
    if (target !== device || direction !== '[Reverse]' || remote !== endpoint) continue;
    if (local === endpoint) return true;
    throw new Error(
      'Device port ' + endpoint.slice(4) + ' is in use. Select another port with --port.'
    );
  }
  return false;
}

function checkReverseResult(result) {
  if (!/result:\s*OK|\[Success\]/i.test(result)) {
    throw new Error('Cannot forward Metro over USB: ' + result);
  }
}

function reverseMetroPort(hdc, target, port) {
  const endpoint = 'tcp:' + port;
  if (hasReversePort(hdc('-t', target, 'fport', 'ls'), target, endpoint)) return;
  checkReverseResult(hdc('-t', target, 'rport', endpoint, endpoint));
}

// USB reconnects and HDC restarts drop reverse tunnels even when Metro stays up.
// Poll off the JS thread, never change devices, and leave existing tunnels alone.
function watchMetroPort(instance, { target, warn = console.warn, run } = {}) {
  if (!instance?.server?.addListener || instance.location.protocol !== 'http') return;
  const port = instance.location.port;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return;
  const endpoint = 'tcp:' + port;
  const exec = require('node:util').promisify(require('node:child_process').execFile);
  const hdc = run ?? (async (...args) => (await exec('hdc', args, { timeout: 4000 })).stdout);
  let stopped = false;
  let timer;
  let warning;
  instance.server.addListener('close', () => {
    stopped = true;
    clearTimeout(timer);
  });
  async function check() {
    try {
      if (!target) {
        const single = (await hdc('list', 'targets')).trim();
        if (stopped || !/^[\w.:-]+$/.test(single)) return;
        target = single;
      }
      const list = await hdc('-t', target, 'fport', 'ls');
      if (stopped || hasReversePort(list, target, endpoint)) return;
      const devices = (await hdc('list', 'targets')).trim().split(/\s+/);
      if (stopped || !devices.includes(target)) return;
      checkReverseResult(await hdc('-t', target, 'rport', endpoint, endpoint));
      warning = undefined;
    } catch (error) {
      if (error.code === 'ENOENT') stopped = true;
      else if (!stopped && warning !== error.message) {
        warning = error.message;
        warn('HarmonyOS Metro: ' + warning);
      }
    } finally {
      if (!stopped) timer = setTimeout(check, 5000).unref();
    }
  }
  void check();
}

module.exports = { metroPort, reverseMetroPort, watchMetroPort };
