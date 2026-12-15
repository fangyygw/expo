export interface UpdateLog {
  timestamp: number;
  message: string;
  code: string;
  level: string;
}

export interface UpdateOptionsOverride {
  updateUrl: string;
  requestHeaders?: Record<string, string> | null;
}

export interface UpdateRollback {
  commitTime: string;
}

export interface UpdateFailure {
  message: string;
  code: string;
}

export class UpdateState {
  public isStartupProcedureRunning: boolean = false;
  public isUpdateAvailable: boolean = false;
  public isUpdatePending: boolean = false;
  public isChecking: boolean = false;
  public isDownloading: boolean = false;
  public isRestarting: boolean = false;
  public restartCount: number = 0;
  public sequenceNumber: number = 0;
  public downloadProgress: number = 0;
  public latestManifestString?: string;
  public downloadedManifestString?: string;
  public lastCheckForUpdateTimeString?: string;
  public rollback?: UpdateRollback;
  public checkError?: UpdateFailure;
  public downloadError?: UpdateFailure;
}

export class UpdateResponse {
  public isAvailable?: boolean;
  public isNew?: boolean;
  public isRollBackToEmbedded: boolean = false;
  public manifestString?: string;
  public reason?: string;

  constructor(download: boolean, available: boolean, reason: string = '') {
    if (download) {
      this.isNew = available;
    } else {
      this.isAvailable = available;
      if (reason) {
        this.reason = reason;
      }
    }
  }
}

export interface UpdatesController {
  checkForUpdateAsync(): Promise<UpdateResponse>;
  fetchUpdateAsync(): Promise<UpdateResponse>;
  reload(): Promise<void>;
}
