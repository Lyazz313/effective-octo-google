export { createWorkspaceClient } from './client.ts';
export type { WorkspaceClient, WorkspaceClientOptions } from './client.ts';

export { DEFAULT_WORKSPACE_SCOPES, loadConfig, loadEnvFile } from './config.ts';
export type { OctoConfig, OctoMode } from './config.ts';

export { OctoError, isRetryableStatus } from './errors.ts';
export type { OctoErrorCode, OctoErrorOptions } from './errors.ts';

export {
  DemoTokenProvider,
  OAuth2TokenProvider,
  ServiceAccountTokenProvider,
  StaticTokenProvider,
  TokenStore,
  UnconfiguredTokenProvider,
  createPkcePair,
  createServiceAccountJwt,
  createTokenProvider,
} from './auth/index.ts';
export type { AuthStatus, AuthStrategy, StoredOAuthTokens, TokenProvider } from './auth/index.ts';

export { FetchHttpTransport, appendQueryParams } from './http/client.ts';
export type { FetchTransportOptions, HttpMethod, HttpRequest, HttpResponse, HttpTransport } from './http/client.ts';

export { MockWorkspaceTransport } from './demo/mock-transport.ts';

export { DriveService } from './services/drive.ts';
export type { DriveFile, DriveListOptions, DriveListResult, UploadTextFileOptions } from './services/drive.ts';

export { SheetsService } from './services/sheets.ts';
export type {
  CellValue,
  SheetAppendResult,
  SheetUpdateResult,
  SheetValuesResult,
  SpreadsheetMetadata,
  ValueInputOption,
  ValueRenderOption,
} from './services/sheets.ts';

export { GmailService, encodeMimeMessage, extractHeader, summarizeGmailMessage } from './services/gmail.ts';
export type {
  GmailListOptions,
  GmailMessage,
  GmailMessageHeader,
  GmailMessageRef,
  GmailSummary,
  SendEmailOptions,
} from './services/gmail.ts';

export { CalendarService } from './services/calendar.ts';
export type {
  CalendarEvent,
  CalendarInfo,
  CreateEventOptions,
  ListEventsOptions,
} from './services/calendar.ts';

export { generateWorkspaceDigest } from './workflows/digest.ts';
export type { DailyDigestOptions, DailyDigestResult } from './workflows/digest.ts';
