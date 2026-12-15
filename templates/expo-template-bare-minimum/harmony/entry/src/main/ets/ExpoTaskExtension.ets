import { WorkSchedulerExtensionAbility, workScheduler } from '@kit.BackgroundTasksKit';
import { AppLoader } from '@expo-rnoh/unimodules-app-loader';

export default class ExpoTaskExtension extends WorkSchedulerExtensionAbility {
  public override onWorkStart(work: workScheduler.WorkInfo): void {
    const taskName = work.parameters?.['taskName'];
    if (typeof taskName !== 'string' || !taskName) return;
    new AppLoader(this.context.filesDir).enqueue(work.workId, taskName);
  }

  public override onWorkStop(work: workScheduler.WorkInfo): void {
    new AppLoader(this.context.filesDir).stop(work.workId);
  }
}
