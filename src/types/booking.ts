export type SeatStatus = 'AVAILABLE' | 'BOOKED';

export interface SeatRecord {
  seatId: string;
  row: string;
  col: number;
  status: SeatStatus;
  studentName: string | null;
  studentId: string | null;
  bookedAt: string | null;
}

export interface BookingSummary {
  total: number;
  available: number;
  booked: number;
}

export interface SeatsStatePayload {
  seats: SeatRecord[];
  summary: BookingSummary;
  warnings: string[];
  rows: number;
  cols: number;
}

export interface BookingActionResponse extends SeatsStatePayload {
  success: boolean;
  message: string;
  seat: SeatRecord | null;
}
