export interface SSEEvent {
  type: 'FILE_CLEAN' | 'FILE_INFECTED' | 'JOB_PROGRESS' | 'JOB_COMPLETE';
  fileId?: string;
  fileName?: string;
  ownerId?: string;
  detail?: string;
  timestamp?: string;
}

export interface JobStatus {
  job: string;
  executionId: string;
  status: string;
}

