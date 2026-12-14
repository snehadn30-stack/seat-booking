import type { SeatRecord } from '../types/booking.ts';

export type SeatFilter = 'ALL' | 'AVAILABLE' | 'BOOKED';

interface SeatGridProps {
  seats: SeatRecord[];
  rows: number;
  cols: number;
  selectedSeatId: string | null;
  filter: SeatFilter;
  onSelectSeat: (seatId: string) => void;
}

export function SeatGrid({
  seats,
  rows,
  cols,
  selectedSeatId,
  filter,
  onSelectSeat,
}: SeatGridProps) {
  const rowLabels = Array.from({ length: rows }, (_, idx) => String.fromCharCode(65 + idx));
  const colNumbers = Array.from({ length: cols }, (_, idx) => idx + 1);

  return (
    <section
      aria-label="Classroom seating layout"
      className="bg-white border border-slate-200 rounded-xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Classroom Layout</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            5 rows (A–E) · 8 columns (1–8) · Click any seat to inspect or reserve
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-emerald-50 border border-emerald-500 inline-block" />
            Available
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-rose-50 border border-rose-500 inline-block" />
            Booked
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-blue-50 border-2 border-blue-600 inline-block" />
            Selected
          </span>
        </div>
      </div>

      <div className="mb-4 py-2 px-4 rounded-lg bg-slate-100 border border-slate-200 text-center text-xs font-medium text-slate-600 tracking-wide">
        Front of Classroom · Lectern &amp; Whiteboard
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-[28px_1fr] gap-2 mb-1.5 items-center">
            <div />
            <div className="grid grid-cols-8 gap-2.5 text-center">
              {colNumbers.map((col) => (
                <div
                  key={col}
                  className="text-[11px] font-mono font-medium text-slate-400 tabular-nums"
                >
                  Col {col}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {rowLabels.map((rowLabel) => {
              const rowSeats = seats.filter((s) => s.row === rowLabel);
              return (
                <div key={rowLabel} className="grid grid-cols-[28px_1fr] gap-2 items-center">
                  <div className="text-xs font-mono font-semibold text-slate-500 text-center">
                    {rowLabel}
                  </div>
                  <div className="grid grid-cols-8 gap-2.5">
                    {rowSeats.map((seat) => {
                      const isSelected = seat.seatId === selectedSeatId;
                      const isBooked = seat.status === 'BOOKED';
                      const matchesFilter =
                        filter === 'ALL' ||
                        (filter === 'AVAILABLE' && !isBooked) ||
                        (filter === 'BOOKED' && isBooked);

                      const tileColors = isBooked
                        ? 'bg-rose-50 border-rose-400 text-rose-800 hover:bg-rose-100/80'
                        : 'bg-emerald-50 border-emerald-400 text-emerald-800 hover:bg-emerald-100/80';

                      const selectionRing = isSelected
                        ? 'ring-2 ring-blue-600 ring-offset-1 border-blue-600'
                        : '';

                      const dimClass = matchesFilter ? 'opacity-100' : 'opacity-30';

                      return (
                        <button
                          key={seat.seatId}
                          type="button"
                          onClick={() => onSelectSeat(seat.seatId)}
                          title={
                            isBooked
                              ? `Seat ${seat.seatId} — Booked by ${seat.studentName} (${seat.studentId})`
                              : `Seat ${seat.seatId} — Available`
                          }
                          aria-pressed={isSelected}
                          aria-label={`Seat ${seat.seatId}, ${isBooked ? `Booked by ${seat.studentName}` : 'Available'}`}
                          className={`group flex flex-col items-center justify-center min-h-[62px] px-1.5 py-2 rounded-lg border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer ${tileColors} ${selectionRing} ${dimClass}`}
                        >
                          <span className="font-mono text-sm font-bold leading-tight tabular-nums">
                            {seat.seatId}
                          </span>
                          <span className="text-[10px] font-semibold tracking-wide mt-0.5 leading-none">
                            {isBooked ? 'BOOKED' : 'AVAIL'}
                          </span>
                          {isBooked && seat.studentId ? (
                            <span className="text-[10px] font-mono text-rose-700/90 mt-1 max-w-full truncate leading-none">
                              {seat.studentId}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
