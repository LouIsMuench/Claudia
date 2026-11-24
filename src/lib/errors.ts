/** The network is gone: the work keeps its state and resumes when online. */
export class OfflineError extends Error {}

/** The work cannot run yet (e.g. no API key): it waits without failing. */
export class BlockedError extends Error {}

/** A backup file that cannot be restored; the message is for the user. */
export class BackupError extends Error {}
