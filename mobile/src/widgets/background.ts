import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { updateWidgets, widgetsSupported } from './update';

const TASK = 'update-widgets';

if (widgetsSupported) {
  TaskManager.defineTask(TASK, async () => {
    try {
      await updateWidgets(true);
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch (error) {
      console.error('[widgets] background update failed', error);
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

// The system decides the exact moment; three hours is the shortest gap.
export async function scheduleWidgetUpdates() {
  if (!widgetsSupported) return;
  await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 180 });
}
