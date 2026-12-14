import type {
  BookingActionResponse,
  BookingSummary,
  SeatRecord,
  SeatsStatePayload,
} from '../types/booking.ts';

export const CLASSROOM_ROWS = 5;
export const CLASSROOM_COLS = 8;

const STORAGE_KEY = 'classroom_seat_bookings_v1';
const CSV_HEADER = 'seatId,studentName,studentId,bookedAt';
const MAX_NAME_LENGTH = 80;
const MAX_STUDENT_ID_LENGTH = 32;

function createEmptySeats(): Map<string, SeatRecord> {
  const map = new Map<string, SeatRecord>();
  for (let r = 0; r < CLASSROOM_ROWS; r++) {
    const rowLabel = String.fromCharCode(65 + r);
    for (let c = 1; c <= CLASSROOM_COLS; c++) {
      const seatId = `${rowLabel}${c}`;
      map.set(seatId, {
        seatId,
        row: rowLabel,
        col: c,
        status: 'AVAILABLE',
        studentName: null,
        studentId: null,
        bookedAt: null,
      });
    }
  }
  return map;
}

function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

function escapeCsv(value: string): string {
  const sanitized = value.replace(/\r|\n/g, ' ');
  const needsQuotes =
    sanitized.includes(',') ||
    sanitized.includes('"') ||
    sanitized.startsWith(' ') ||
    sanitized.endsWith(' ');

  if (!needsQuotes) {
    return sanitized;
  }
  return `"${sanitized.replace(/"/g, '""')}"`;
}

function parseCsvLine(line: string): string[] | null {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  let justClosedQuote = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
          justClosedQuote = true;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === ',') {
        fields.push(current);
        current = '';
        justClosedQuote = false;
      } else if (justClosedQuote) {
        return null;
      } else if (ch === '"') {
        if (current.length === 0) {
          inQuotes = true;
        } else {
          return null;
        }
      } else {
        current += ch;
      }
    }
  }

  if (inQuotes) {
    return null;
  }

  fields.push(current);
  return fields;
}

export class ClientBookingEngine {
  private seats: Map<string, SeatRecord>;
  private warnings: string[];

  constructor() {
    this.seats = createEmptySeats();
    this.warnings = this.loadFromStorage();
  }

  public getState(): SeatsStatePayload {
    return {
      seats: Array.from(this.seats.values()).map((seat) => ({ ...seat })),
      summary: this.getSummary(),
      warnings: [...this.warnings],
      rows: CLASSROOM_ROWS,
      cols: CLASSROOM_COLS,
    };
  }

  public getSummary(): BookingSummary {
    const total = this.seats.size;
    let booked = 0;
    for (const seat of this.seats.values()) {
      if (seat.status === 'BOOKED') {
        booked++;
      }
    }
    return {
      total,
      booked,
      available: Math.max(0, total - booked),
    };
  }

  public bookSeat(rawSeatId: string | null, rawStudentName: string, rawStudentId: string): BookingActionResponse {
    if (!rawSeatId || rawSeatId.trim() === '') {
      return this.fail('Please select a seat from the classroom grid first.', null);
    }

    const seat = this.seats.get(rawSeatId.trim().toUpperCase()) ?? null;
    if (!seat) {
      return this.fail(`Seat '${rawSeatId.trim()}' does not exist in this classroom.`, null);
    }

    if (seat.status === 'BOOKED') {
      return this.fail(
        `Double booking is not allowed. Seat ${seat.seatId} is already booked by ${seat.studentName} (${seat.studentId}).`,
        seat
      );
    }

    const cleanName = rawStudentName.trim();
    if (!cleanName) {
      return this.fail('Student Name is required and cannot be blank.', seat);
    }

    const cleanStudentId = rawStudentId.trim();
    if (!cleanStudentId) {
      return this.fail('Student USN / ID is required and cannot be blank.', seat);
    }

    if (cleanName.length > MAX_NAME_LENGTH) {
      return this.fail(`Student Name must be ${MAX_NAME_LENGTH} characters or fewer.`, seat);
    }
    if (cleanStudentId.length > MAX_STUDENT_ID_LENGTH) {
      return this.fail(`Student USN / ID must be ${MAX_STUDENT_ID_LENGTH} characters or fewer.`, seat);
    }

    const existingForStudent = this.findSeatByStudentId(cleanStudentId);
    if (existingForStudent) {
      return this.fail(
        `Student ID '${cleanStudentId}' already has an active booking on seat ${existingForStudent.seatId}.`,
        seat
      );
    }

    seat.status = 'BOOKED';
    seat.studentName = cleanName;
    seat.studentId = cleanStudentId;
    seat.bookedAt = formatTimestamp(new Date());

    if (!this.saveToStorage()) {
      seat.status = 'AVAILABLE';
      seat.studentName = null;
      seat.studentId = null;
      seat.bookedAt = null;
      return this.fail('Could not save booking to browser storage. No changes were applied.', seat);
    }

    return this.ok(
      `Seat ${seat.seatId} booked successfully for ${cleanName} (${cleanStudentId}).`,
      seat
    );
  }

  public cancelBooking(rawSeatId: string | null): BookingActionResponse {
    if (!rawSeatId || rawSeatId.trim() === '') {
      return this.fail('Please select a booked seat to cancel.', null);
    }

    const seat = this.seats.get(rawSeatId.trim().toUpperCase()) ?? null;
    if (!seat) {
      return this.fail(`Seat '${rawSeatId.trim()}' does not exist in this classroom.`, null);
    }

    if (seat.status !== 'BOOKED') {
      return this.fail(
        `Cannot cancel seat ${seat.seatId} because it is currently available (not booked).`,
        seat
      );
    }

    const prevName = seat.studentName;
    const prevStudentId = seat.studentId;
    const prevBookedAt = seat.bookedAt;

    seat.status = 'AVAILABLE';
    seat.studentName = null;
    seat.studentId = null;
    seat.bookedAt = null;

    if (!this.saveToStorage()) {
      seat.status = 'BOOKED';
      seat.studentName = prevName;
      seat.studentId = prevStudentId;
      seat.bookedAt = prevBookedAt;
      return this.fail('Could not update browser storage while cancelling. Booking remains active.', seat);
    }

    return this.ok(
      `Booking for seat ${seat.seatId} (${prevName} - ${prevStudentId}) has been cancelled.`,
      seat
    );
  }

  public resetAllBookings(): BookingActionResponse {
    const snapshot = Array.from(this.seats.values()).map((seat) => ({ ...seat }));
    for (const seat of this.seats.values()) {
      seat.status = 'AVAILABLE';
      seat.studentName = null;
      seat.studentId = null;
      seat.bookedAt = null;
    }

    if (!this.saveToStorage()) {
      for (const prev of snapshot) {
        const seat = this.seats.get(prev.seatId);
        if (seat) {
          seat.status = prev.status;
          seat.studentName = prev.studentName;
          seat.studentId = prev.studentId;
          seat.bookedAt = prev.bookedAt;
        }
      }
      return this.fail('Could not clear browser storage. Previous bookings remain active.', null);
    }

    this.warnings = [];
    return this.ok('All classroom bookings have been cleared.', null);
  }

  public exportCsv(): string {
    const rows: string[] = [CSV_HEADER];
    for (const seat of this.seats.values()) {
      if (seat.status === 'BOOKED') {
        rows.push(
          [
            escapeCsv(seat.seatId),
            escapeCsv(seat.studentName ?? ''),
            escapeCsv(seat.studentId ?? ''),
            escapeCsv(seat.bookedAt ?? ''),
          ].join(',')
        );
      }
    }
    return rows.join('\n') + '\n';
  }

  public importCsv(csvText: string): BookingActionResponse {
    const nextMap = createEmptySeats();
    const parseWarnings = this.applyCsvText(csvText, nextMap);

    let importedCount = 0;
    for (const seat of nextMap.values()) {
      if (seat.status === 'BOOKED') {
        importedCount++;
      }
    }

    if (importedCount === 0 && parseWarnings.length > 0) {
      return this.fail(
        `No valid bookings were found in the CSV file (${parseWarnings[0]}). Existing bookings were kept.`,
        null
      );
    }

    const previousSeats = this.seats;
    this.seats = nextMap;
    this.warnings = parseWarnings;

    if (!this.saveToStorage()) {
      this.seats = previousSeats;
      return this.fail('Could not save imported bookings to browser storage.', null);
    }

    const suffix = parseWarnings.length > 0 ? ` (${parseWarnings.length} invalid row(s) skipped)` : '';
    return this.ok(`Imported ${importedCount} booking(s) from CSV${suffix}.`, null);
  }

  public clearWarnings(): void {
    this.warnings = [];
  }

  private findSeatByStudentId(studentId: string): SeatRecord | null {
    const target = studentId.trim().toUpperCase();
    if (!target) {
      return null;
    }
    for (const seat of this.seats.values()) {
      if (seat.status === 'BOOKED' && seat.studentId?.trim().toUpperCase() === target) {
        return seat;
      }
    }
    return null;
  }

  private loadFromStorage(): string[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      return this.applyCsvText(raw, this.seats);
    } catch {
      return ['Browser storage is unavailable in this session; bookings will stay in memory until closed.'];
    }
  }

  private saveToStorage(): boolean {
    try {
      window.localStorage.setItem(STORAGE_KEY, this.exportCsv());
      return true;
    } catch {
      return false;
    }
  }

  private applyCsvText(raw: string, seatMap: Map<string, SeatRecord>): string[] {
    const warnings: string[] = [];
    const seenSeats = new Set<string>();
    const seenStudentIds = new Set<string>();
    const lines = raw.split(/\r?\n/);

    for (let idx = 0; idx < lines.length; idx++) {
      const lineNumber = idx + 1;
      let line = lines[idx];

      if (lineNumber === 1 && line.startsWith('\uFEFF')) {
        line = line.slice(1);
      }

      if (line.trim() === '') {
        continue;
      }

      if (lineNumber === 1 && line.trim().toLowerCase() === CSV_HEADER.toLowerCase()) {
        continue;
      }

      const fields = parseCsvLine(line);
      if (!fields || fields.length !== 4) {
        warnings.push(`Line ${lineNumber} skipped: malformed CSV record.`);
        continue;
      }

      const seatId = fields[0].trim().toUpperCase();
      const studentName = fields[1].trim();
      const studentId = fields[2].trim();
      const bookedAt = fields[3].trim();

      if (!seatId || !studentName || !studentId) {
        warnings.push(`Line ${lineNumber} skipped: missing required seat or student fields.`);
        continue;
      }

      const seat = seatMap.get(seatId);
      if (!seat) {
        warnings.push(`Line ${lineNumber} skipped: unknown seat ID '${seatId}'.`);
        continue;
      }

      if (seenSeats.has(seatId)) {
        warnings.push(`Line ${lineNumber} skipped: duplicate booking for seat '${seatId}'.`);
        continue;
      }
      seenSeats.add(seatId);

      const normalizedStudentId = studentId.toUpperCase();
      if (seenStudentIds.has(normalizedStudentId)) {
        warnings.push(`Line ${lineNumber} skipped: duplicate active booking for student ID '${studentId}'.`);
        continue;
      }
      seenStudentIds.add(normalizedStudentId);

      seat.status = 'BOOKED';
      seat.studentName = studentName;
      seat.studentId = studentId;
      seat.bookedAt = bookedAt;
    }

    return warnings;
  }

  private ok(message: string, seat: SeatRecord | null): BookingActionResponse {
    return {
      success: true,
      message,
      seat: seat ? { ...seat } : null,
      ...this.getState(),
    };
  }

  private fail(message: string, seat: SeatRecord | null): BookingActionResponse {
    return {
      success: false,
      message,
      seat: seat ? { ...seat } : null,
      ...this.getState(),
    };
  }
}
