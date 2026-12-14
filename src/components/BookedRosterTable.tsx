import type { SeatRecord } from '../types/booking.ts';

interface BookedRosterTableProps {
  seats: SeatRecord[];
  onSelectSeat: (seatId: string) => void;
  onRequestCancelSeat: (seat: SeatRecord) => void;
  onSwitchToMap: () => void;
}

export function BookedRosterTable({
  seats,
  onSelectSeat,
  onRequestCancelSeat,
  onSwitchToMap,
}: BookedRosterTableProps) {
  const bookedSeats = seats.filter((s) => s.status === 'BOOKED');

  if (bookedSeats.length === 0) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <h2 className="text-base font-semibold text-slate-900">No Active Seat Bookings</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
          All 40 classroom seats are currently available. Select an available seat on the Seat Map to record a booking.
        </p>
        <button
          type="button"
          onClick={onSwitchToMap}
          className="mt-5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          Open Seat Map
        </button>
      </section>
    );
  }

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Active Bookings Roster</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {bookedSeats.length} reserved seat{bookedSeats.length === 1 ? '' : 's'} synced to CSV storage
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-5">Seat ID</th>
              <th className="py-3 px-5">Student Name</th>
              <th className="py-3 px-5">Student USN / ID</th>
              <th className="py-3 px-5">Booked Timestamp</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {bookedSeats.map((seat) => (
              <tr key={seat.seatId} className="hover:bg-slate-50/80 transition-colors">
                <td className="py-2.5 px-5 font-mono font-semibold text-slate-900 tabular-nums">
                  {seat.seatId}
                </td>
                <td className="py-2.5 px-5 font-medium text-slate-800">{seat.studentName}</td>
                <td className="py-2.5 px-5 font-mono text-slate-700">{seat.studentId}</td>
                <td className="py-2.5 px-5 font-mono text-xs text-slate-500 tabular-nums">
                  {seat.bookedAt || 'Saved record'}
                </td>
                <td className="py-2.5 px-5 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSeat(seat.seatId);
                      onSwitchToMap();
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestCancelSeat(seat)}
                    className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-md transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
