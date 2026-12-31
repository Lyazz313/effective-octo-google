import { OctoError } from '../errors.ts';
import type { HttpTransport } from '../http/client.ts';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

export interface CalendarInfo {
  id: string;
  summary: string;
  timeZone?: string;
  primary?: boolean;
}

export interface CalendarEvent {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  attendees?: Array<{
    email: string;
    responseStatus?: string;
  }>;
}

export interface ListEventsOptions {
  calendarId?: string;
  timeMin?: string;
  timeMax?: string;
  maxResults?: number;
  query?: string;
  singleEvents?: boolean;
}

export interface CreateEventOptions {
  calendarId?: string;
  summary: string;
  description?: string;
  location?: string;
  startIso: string;
  endIso: string;
  timeZone?: string;
  attendees?: string[];
}

/**
 * Service client untuk Google Calendar API v3.
 */
export class CalendarService {
  private readonly http: HttpTransport;

  constructor(http: HttpTransport) {
    this.http = http;
  }

  async listCalendars(): Promise<CalendarInfo[]> {
    const res = await this.http.request<{ items?: CalendarInfo[] }>({
      method: 'GET',
      url: `${CALENDAR_API_BASE}/users/me/calendarList`,
    });
    return res.data.items ?? [];
  }

  async listEvents(options: ListEventsOptions = {}): Promise<CalendarEvent[]> {
    const calendarId = options.calendarId ?? 'primary';
    const singleEvents = options.singleEvents ?? true;

    const res = await this.http.request<{ items?: CalendarEvent[] }>({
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

  async createEvent(options: CreateEventOptions): Promise<CalendarEvent> {
    if (!options.summary.trim() || !options.startIso.trim() || !options.endIso.trim()) {
      throw new OctoError('summary, startIso, dan endIso wajib diisi.', {
        code: 'VALIDATION_ERROR',
      });
    }

    const calendarId = options.calendarId ?? 'primary';
    const timeZone = options.timeZone ?? 'Asia/Jakarta';

    const body: Record<string, unknown> = {
      summary: options.summary.trim(),
      description: options.description,
      location: options.location,
      start: { dateTime: options.startIso, timeZone },
      end: { dateTime: options.endIso, timeZone },
    };

    if (options.attendees && options.attendees.length > 0) {
      body['attendees'] = options.attendees.map((email) => ({ email: email.trim() }));
    }

    const res = await this.http.request<CalendarEvent>({
      method: 'POST',
      url: `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events`,
      body,
    });
    return res.data;
  }

  async deleteEvent(eventId: string, calendarId = 'primary'): Promise<void> {
    if (!eventId.trim()) {
      throw new OctoError('eventId tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
    }

    await this.http.request<void>({
      method: 'DELETE',
      url: `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    });
  }
}
