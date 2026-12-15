import * as Npm from '../../Npm';
import { Task } from '../../TasksRunner';
import { TaskArgs } from '../types';

/**
 * Checks whether the environment allows to proceed with any further tasks.
 */
export const checkEnvironmentTask = new Task<TaskArgs>(
  {
    name: 'checkEnvironmentTask',
    required: true,
    // Rechecking npm login on retry must not rewind the upload checkpoint.
    backupable: false,
  },
  async (): Promise<void | symbol> => {
    const npmUser = await Npm.whoamiAsync();

    if (!npmUser) {
      throw new Error(
        '❗️ You must be logged in to NPM to publish packages, please run `npm login` first'
      );
    }
  }
);
