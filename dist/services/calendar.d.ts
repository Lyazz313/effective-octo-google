import type { HttpTransport } from '../http/client.ts';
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
export declare class CalendarService {
    private readonly http;
    constructor(http: HttpTransport);
    listCalendars(): Promise<CalendarInfo[]>;
    listEvents(options?: ListEventsOptions): Promise<CalendarEvent[]>;
    createEvent(options: CreateEventOptions): Promise<CalendarEvent>;
    deleteEvent(eventId: string, calendarId?: string): Promise<void>;
}
//# sourceMappingURL=calendar.d.ts.map