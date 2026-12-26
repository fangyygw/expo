import { CaseConditionError } from '../registry';

const MISSING_APP_GROUP_RE = /FailedToResolveAppGroupIdException|failed to fetch the app group/i;

export function isMissingAppGroupError(error: unknown): boolean {
  const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return MISSING_APP_GROUP_RE.test(msg);
}

export function rethrowMissingAppGroup(error: unknown): void {
  if (isMissingAppGroupError(error)) {
    throw new CaseConditionError(
      '当前 iOS 宿主未配置 App Group 共享容器（Share Extension），无法读取或清理入站分享记录。'
    );
  }
}
