import { CommandError } from '../../utils/errors';
import { freePortAsync } from '../../utils/freeport';

// Both Metro's localhost mode and the DevEco simulator bind an IPv4 socket.
// On macOS a probe of :: or localhost can succeed while 127.0.0.1 is occupied.
export async function getHarmonyPortAsync(start: number) {
  const port = await freePortAsync(start, ['127.0.0.1', null, 'localhost']);
  if (!port) throw new CommandError('NO_PORT_FOUND', 'No free port for HarmonyOS.');
  return port;
}
