import { OctoError } from "../errors.js";
const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
/**
 * Service client untuk Google Sheets API v4.
 */
export class SheetsService {
    http;
    constructor(http) {
        this.http = http;
    }
    async getSpreadsheet(spreadsheetId) {
        if (!spreadsheetId.trim()) {
            throw new OctoError('spreadsheetId tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
        }
        const res = await this.http.request({
            method: 'GET',
            url: `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}`,
        });
        return res.data;
    }
    async readRange(spreadsheetId, range, valueRenderOption = 'FORMATTED_VALUE') {
        if (!spreadsheetId.trim() || !range.trim()) {
            throw new OctoError('spreadsheetId dan range wajib diisi.', { code: 'VALIDATION_ERROR' });
        }
        const res = await this.http.request({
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
    async updateRange(spreadsheetId, range, values, valueInputOption = 'USER_ENTERED') {
        if (!spreadsheetId.trim() || !range.trim()) {
            throw new OctoError('spreadsheetId dan range wajib diisi.', { code: 'VALIDATION_ERROR' });
        }
        const res = await this.http.request({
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
    async appendRows(spreadsheetId, range, values, valueInputOption = 'USER_ENTERED') {
        if (!spreadsheetId.trim() || !range.trim()) {
            throw new OctoError('spreadsheetId dan range wajib diisi.', { code: 'VALIDATION_ERROR' });
        }
        const res = await this.http.request({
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
    async createSpreadsheet(title, sheetTitles) {
        if (!title.trim()) {
            throw new OctoError('Judul spreadsheet tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
        }
        const body = {
            properties: { title: title.trim() },
        };
        if (sheetTitles && sheetTitles.length > 0) {
            body['sheets'] = sheetTitles.map((sheetTitle) => ({
                properties: { title: sheetTitle },
            }));
        }
        const res = await this.http.request({
            method: 'POST',
            url: SHEETS_API_BASE,
            body,
        });
        return res.data;
    }
}
//# sourceMappingURL=sheets.js.map