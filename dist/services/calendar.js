import { OctoError } from "../errors.js";
const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';
/**
 * Service client untuk Google Calendar API v3.
 */
export class CalendarService {
    http;
    constructor(http) {
        this.http = http;
    }
    async listCalendars() {
        const res = await this.http.request({
            method: 'GET',
            url: `${CALENDAR_API_BASE}/users/me/calendarList`,
        });
        return res.data.items ?? [];
    }
    async listEvents(options = {}) {
        const calendarId = options.calendarId ?? 'primary';
        const singleEvents = options.singleEvents ?? true;
        const res = await this.http.request({
            method: 'GET',
            url: `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events`,
            query: {
                timeMin: options.timeMin ?? new Date().toISOString(),
                timeMax: options.timeMax,
                maxResults: options.maxResults ?? 15,
                q: options.query,
                singleEvents,
                orderBy: singleEvents ? 'startTime' : undefined,
            },
        });
        return res.data.items ?? [];
    }
    async createEvent(options) {
        if (!options.summary.trim() || !options.startIso.trim() || !options.endIso.trim()) {
            throw new OctoError('summary, startIso, dan endIso wajib diisi.', {
                code: 'VALIDATION_ERROR',
            });
        }
        const calendarId = options.calendarId ?? 'primary';
        const timeZone = options.timeZone ?? 'Asia/Jakarta';
        const body = {
            summary: options.summary.trim(),
            description: options.description,
            location: options.location,
            start: { dateTime: options.startIso, timeZone },
            end: { dateTime: options.endIso, timeZone },
        };
        if (options.attendees && options.attendees.length > 0) {
            body['attendees'] = options.attendees.map((email) => ({ email: email.trim() }));
        }
        const res = await this.http.request({
            method: 'POST',
            url: `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events`,
            body,
        });
        return res.data;
    }
    async deleteEvent(eventId, calendarId = 'primary') {
        if (!eventId.trim()) {
            throw new OctoError('eventId tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
        }
        await this.http.request({
            method: 'DELETE',
            url: `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
        });
    }
}
//# sourceMappingURL=calendar.js.map