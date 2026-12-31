import type { HttpTransport } from '../http/client.ts';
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
export declare class SheetsService {
    private readonly http;
    constructor(http: HttpTransport);
    getSpreadsheet(spreadsheetId: string): Promise<SpreadsheetMetadata>;
    readRange(spreadsheetId: string, range: string, valueRenderOption?: ValueRenderOption): Promise<SheetValuesResult>;
    updateRange(spreadsheetId: string, range: string, values: CellValue[][], valueInputOption?: ValueInputOption): Promise<SheetUpdateResult>;
    appendRows(spreadsheetId: string, range: string, values: CellValue[][], valueInputOption?: ValueInputOption): Promise<SheetAppendResult>;
    createSpreadsheet(title: string, sheetTitles?: string[]): Promise<SpreadsheetMetadata>;
}
//# sourceMappingURL=sheets.d.ts.map