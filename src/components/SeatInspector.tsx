import type { FormEvent } from 'react';
import type { SeatRecord } from '../types/booking.ts';

export interface FeedbackNotice {
  type: 'success' | 'error' | 'info';
  text: string;
}

interface SeatInspectorProps {
  selectedSeat: SeatRecord | null;
  studentName: string;
  studentId: string;
  isSubmitting: boolean;
  feedback: FeedbackNotice | null;
  onStudentNameChange: (val: string) => void;
  onStudentIdChange: (val: string) => void;
  onBook: () => void;
  onCancelRequest: () => void;
  onClearFields: () => void;
}

export function SeatInspector({
  selectedSeat,
  studentName,
  studentId,
  isSubmitting,
  feedback,
  onStudentNameChange,
  onStudentIdChange,
  onBook,
  onCancelRequest,
  onClearFields,
}: SeatInspectorProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onBook();
  };

  const isBooked = selectedSeat?.status === 'BOOKED';

  const statusText = !selectedSeat
    ? 'No seat selected'
    : isBooked
      ? 'Booked'
      : 'Available';

  const statusTextColor = !selectedSeat
    ? 'text-slate-500'
    : isBooked
      ? 'text-rose-700'
      : 'text-emerald-700';

  return (
    <aside className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Selected Seat Details</h2>
          <span className={`text-xs font-semibold ${statusTextColor}`}>{statusText}</span>
        </div>

        <dl className="divide-y divide-slate-100 text-sm mt-1">
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500">Seat ID</dt>
            <dd className="font-mono font-semibold text-slate-900 tabular-nums">
              {selectedSeat ? selectedSeat.seatId : '—'}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500 shrink-0">Student Name</dt>
            <dd className="font-medium text-slate-900 text-right truncate">
              {selectedSeat?.studentName ?? '—'}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500 shrink-0">Student USN</dt>
            <dd className="font-mono text-slate-900 text-right truncate">
              {selectedSeat?.studentId ?? '—'}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500 shrink-0">Booked Time</dt>
            <dd className="font-mono text-xs text-slate-600 text-right tabular-nums">
              {selectedSeat?.bookedAt ? selectedSeat.bookedAt : '—'}
            </dd>
          </div>
        </dl>

        <div className="mt-5 pt-4 border-t border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">Booking &amp; Cancellation</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Select an available seat and enter student details to reserve, or cancel an active seat booking.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
            <div>
              <label htmlFor="student-name-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Student Name
              </label>
              <input
                id="student-name-input"
                type="text"
                value={studentName}
                onChange={(e) => onStudentNameChange(e.target.value)}
                placeholder="e.g. Sneha D N"
                maxLength={80}
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="student-usn-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Student USN / ID
              </label>
              <input
                id="student-usn-input"
                type="text"
                value={studentId}
                onChange={(e) => onStudentIdChange(e.target.value)}
                placeholder="e.g. 4JN25IS142"
                maxLength={32}
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            {feedback ? (
              <div
                role="status"
                aria-live="polite"
                className={`text-xs px-3 py-2.5 rounded-lg border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : feedback.type === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-blue-50 border-blue-200 text-blue-800'
                }`}
              >
                {feedback.text}
              </div>
            ) : null}

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer whitespace-nowrap"
              >
                {isSubmitting ? 'Processing...' : 'Book Selected Seat'}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={onCancelRequest}
                className={`w-full py-2.5 px-4 text-sm font-semibold rounded-lg border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-1 cursor-pointer whitespace-nowrap ${
                  isBooked
                    ? 'bg-rose-600 border-rose-600 text-white hover:bg-rose-700'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Cancel Selected Booking
              </button>

              <button
                type="button"
                onClick={onClearFields}
                className="w-full py-2 px-4 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                Clear Input Fields
              </button>
            </div>
          </form>
        </div>
      </div>
    </aside>
  );
}
