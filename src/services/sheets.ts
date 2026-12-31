import { OctoError } from '../errors.ts';
import type { HttpTransport } from '../http/client.ts';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export type CellValue = string | number | boolean | null;
export type ValueInputOption = 'USER_ENTERED' | 'RAW';
export type ValueRenderOption = 'FORMATTED_VALUE' | 'UNFORMATTED_VALUE' | 'FORMULA';

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  spreadsheetUrl?: string;
  properties: {
    title: string;
    locale?: string;
    timeZone?: string;
  };
  sheets?: Array<{
    properties: {
      sheetId: number;
      title: string;
      index: number;
    };
  }>;
}

export interface SheetValuesResult {
  range: string;
  majorDimension: 'ROWS' | 'COLUMNS';
  values: CellValue[][];
}

export interface SheetUpdateResult {
  spreadsheetId: string;
  updatedRange: string;
  updatedRows: number;
  updatedColumns: number;
  updatedCells: number;
}

export interface SheetAppendResult {
  spreadsheetId: string;
  tableRange?: string;
  updates: SheetUpdateResult;
}

/**
 * Service client untuk Google Sheets API v4.
 */
export class SheetsService {
  private readonly http: HttpTransport;

  constructor(http: HttpTransport) {
    this.http = http;
  }

  async getSpreadsheet(spreadsheetId: string): Promise<SpreadsheetMetadata> {
    if (!spreadsheetId.trim()) {
      throw new OctoError('spreadsheetId tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
    }

    const res = await this.http.request<SpreadsheetMetadata>({
      method: 'GET',
      url: `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}`,
    });
    return res.data;
  }

  async readRange(
    spreadsheetId: string,
    range: string,
    valueRenderOption: ValueRenderOption = 'FORMATTED_VALUE',
  ): Promise<SheetValuesResult> {
    if (!spreadsheetId.trim() || !range.trim()) {
      throw new OctoError('spreadsheetId dan range wajib diisi.', { code: 'VALIDATION_ERROR' });
    }

    const res = await this.http.request<Partial<SheetValuesResult>>({
      method: 'GET',
      url: `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
      query: { valueRenderOption },
    });

    return {
      range: res.data.range ?? range,
      majorDimension: res.data.majorDimension ?? 'ROWS',
      values: res.data.values ?? [],
    };
  }

  async updateRange(
    spreadsheetId: string,
    range: string,
    values: CellValue[][],
    valueInputOption: ValueInputOption = 'USER_ENTERED',
  ): Promise<SheetUpdateResult> {
    if (!spreadsheetId.trim() || !range.trim()) {
      throw new OctoError('spreadsheetId dan range wajib diisi.', { code: 'VALIDATION_ERROR' });
    }

    const res = await this.http.request<SheetUpdateResult>({
      method: 'PUT',
      url: `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
      query: { valueInputOption },
      body: {
        range,
        majorDimension: 'ROWS',
        values,
      },
    });
    return res.data;
  }

  async appendRows(
    spreadsheetId: string,
    range: string,
    values: CellValue[][],
    valueInputOption: ValueInputOption = 'USER_ENTERED',
  ): Promise<SheetAppendResult> {
    if (!spreadsheetId.trim() || !range.trim()) {
      throw new OctoError('spreadsheetId dan range wajib diisi.', { code: 'VALIDATION_ERROR' });
    }

    const res = await this.http.request<SheetAppendResult>({
      method: 'POST',
      url: `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}:append`,
      query: {
        valueInputOption,
        insertDataOption: 'INSERT_ROWS',
      },
      body: {
        range,
        majorDimension: 'ROWS',
        values,
      },
    });
    return res.data;
  }

  async createSpreadsheet(title: string, sheetTitles?: string[]): Promise<SpreadsheetMetadata> {
    if (!title.trim()) {
      throw new OctoError('Judul spreadsheet tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
    }

    const body: Record<string, unknown> = {
      properties: { title: title.trim() },
    };
    if (sheetTitles && sheetTitles.length > 0) {
      body['sheets'] = sheetTitles.map((sheetTitle) => ({
        properties: { title: sheetTitle },
      }));
    }

    const res = await this.http.request<SpreadsheetMetadata>({
      method: 'POST',
      url: SHEETS_API_BASE,
      body,
    });
    return res.data;
  }
}
