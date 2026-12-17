import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { registrationProbes } from '../backgroundTestTasks';
import { CaseConditionError } from '../registry';

export const definitionProbe = 'expo-example.definition-probe.v1';
TaskManager.defineTask(definitionProbe, async () => BackgroundTask.BackgroundTaskResult.Success);

export async function withTask(run: (name: string) => Promise<string>) {
  if (!(await TaskManager.isAvailableAsync())) throw new CaseConditionError('当前宿主不支持后台任务。');
  const name = registrationProbes.worker;
  if (await TaskManager.isTaskRegisteredAsync(name)) throw new CaseConditionError('已有同名测试任务正在使用中。');
  try {
    await BackgroundTask.registerTaskAsync(name, { minimumInterval: 120 });
    if (!(await TaskManager.isTaskRegisteredAsync(name))) throw new CaseConditionError('宿主没有注册测试任务。');
    return await run(name);
  } finally {
    if (await TaskManager.isTaskRegisteredAsync(name)) await BackgroundTask.unregisterTaskAsync(name);
  }
}
