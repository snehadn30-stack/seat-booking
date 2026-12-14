import { useRef, useState, type FormEvent } from 'react';
import { Download, RotateCcw, Search, X } from 'lucide-react';
import { BookedRosterTable } from './components/BookedRosterTable.tsx';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { SeatGrid, type SeatFilter } from './components/SeatGrid.tsx';
import { SeatInspector, type FeedbackNotice } from './components/SeatInspector.tsx';
import { ClientBookingEngine } from './services/bookingEngine.ts';
import type { BookingSummary, SeatRecord } from './types/booking.ts';

type ActiveView = 'MAP' | 'ROSTER';

type PendingConfirm =
  | { kind: 'CANCEL_SEAT'; seat: SeatRecord }
  | { kind: 'RESET_ALL' }
  | null;

export default function App() {
  const engineRef = useRef<ClientBookingEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new ClientBookingEngine();
  }
  const engine = engineRef.current;

  const initialState = engine.getState();

  const [seats, setSeats] = useState<SeatRecord[]>(initialState.seats);
  const [summary, setSummary] = useState<BookingSummary>(initialState.summary);
  const [rows] = useState(initialState.rows);
  const [cols] = useState(initialState.cols);
  const [warnings, setWarnings] = useState<string[]>(initialState.warnings);

  const [activeView, setActiveView] = useState<ActiveView>('MAP');
  const [filter, setFilter] = useState<SeatFilter>('ALL');
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');

  const [feedback, setFeedback] = useState<FeedbackNotice | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);

  const selectedSeat = seats.find((s) => s.seatId === selectedSeatId) ?? null;

  const handleSelectSeat = (seatId: string) => {
    setSelectedSeatId(seatId);
    setFeedback(null);
  };

  const handleBook = () => {
    const result = engine.bookSeat(selectedSeatId, studentName, studentId);
    setSeats(result.seats);
    setSummary(result.summary);

    if (result.success) {
      setStudentName('');
      setStudentId('');
      setFeedback({ type: 'success', text: result.message });
    } else {
      setFeedback({ type: 'error', text: result.message });
    }
  };

  const handleCancelRequest = () => {
    if (!selectedSeat) {
      setFeedback({
        type: 'error',
        text: 'Please select a booked seat from the grid before cancelling.',
      });
      return;
    }

    if (selectedSeat.status === 'BOOKED') {
      setPendingConfirm({ kind: 'CANCEL_SEAT', seat: selectedSeat });
      return;
    }

    const result = engine.cancelBooking(selectedSeat.seatId);
    setSeats(result.seats);
    setSummary(result.summary);
    setFeedback({
      type: result.success ? 'success' : 'error',
      text: result.message,
    });
  };

  const handleConfirmModalAction = () => {
    if (!pendingConfirm) {
      return;
    }

    if (pendingConfirm.kind === 'CANCEL_SEAT') {
      const result = engine.cancelBooking(pendingConfirm.seat.seatId);
      setSeats(result.seats);
      setSummary(result.summary);
      setFeedback({
        type: result.success ? 'success' : 'error',
        text: result.message,
      });
    } else if (pendingConfirm.kind === 'RESET_ALL') {
      const result = engine.resetAllBookings();
      setSeats(result.seats);
      setSummary(result.summary);
      setWarnings(result.warnings);
      setFeedback({
        type: result.success ? 'success' : 'error',
        text: result.message,
      });
    }

    setPendingConfirm(null);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    if (!clean) {
      setFeedback({ type: 'error', text: 'Enter a Seat ID (e.g. A1) or Student USN to search.' });
      return;
    }

    const normalized = clean.toUpperCase();
    const bySeat = seats.find((s) => s.seatId === normalized);
    const byStudent = seats.find(
      (s) => s.status === 'BOOKED' && s.studentId?.trim().toUpperCase() === normalized
    );
    const match = bySeat ?? byStudent ?? null;

    if (!match) {
      setFeedback({
        type: 'error',
        text: `No matching seat or active booking found for '${clean}'.`,
      });
      return;
    }

    setSelectedSeatId(match.seatId);
    setActiveView('MAP');
    setFilter('ALL');
    setFeedback({
      type: 'info',
      text:
        match.status === 'BOOKED'
          ? `Found Seat ${match.seatId} — Booked by ${match.studentName} (${match.studentId}).`
          : `Found Seat ${match.seatId} — Currently Available.`,
    });
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setFeedback(null);
  };

  const handleExportCsv = () => {
    const csvContent = engine.exportCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bookings.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-zone Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Classroom Seat Booking
          </span>

          <nav className="flex items-center gap-6" aria-label="Primary views">
            <button
              type="button"
              onClick={() => setActiveView('MAP')}
              className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'MAP'
                  ? 'border-blue-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Seat Map
            </button>
            <button
              type="button"
              onClick={() => setActiveView('ROSTER')}
              className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'ROSTER'
                  ? 'border-blue-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Booked Roster
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] w-full mx-auto px-6 py-6 flex-1 space-y-5">
        {warnings.length > 0 ? (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900 flex items-start justify-between gap-4"
          >
            <div>
              <p className="font-semibold">Startup Storage Notice</p>
              <ul className="list-disc list-inside mt-1 space-y-0.5">
                {warnings.slice(0, 4).map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => {
                engine.clearWarnings();
                setWarnings([]);
              }}
              aria-label="Dismiss startup notice"
              className="text-amber-700 hover:text-amber-900 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : null}

        {/* Summary Metric Strip (single flat surface, hairline dividers) */}
        <section
          aria-label="Classroom capacity summary"
          className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
        >
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Total Seats</p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {summary.total}
              </span>
              <span className="text-xs text-slate-400">
                {rows} rows × {cols} cols
              </span>
            </div>
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Available Seats</p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
                {summary.available}
              </span>
              <span className="text-xs text-slate-400">Ready to book</span>
            </div>
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Booked Seats</p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono tabular-nums text-rose-700">
                {summary.booked}
              </span>
              <span className="text-xs text-slate-400">Active reservations</span>
            </div>
          </div>
        </section>

        {/* Search, Filter & Reset Toolbar */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 max-w-lg">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Seat ID (A1) or Student USN (4JN25IS142)"
                aria-label="Search by Seat ID or Student USN"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Find
            </button>
            {searchQuery ? (
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            ) : null}
          </form>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter seats by status"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
            >
              {(['ALL', 'AVAILABLE', 'BOOKED'] as SeatFilter[]).map((key) => {
                const label =
                  key === 'ALL'
                    ? `All (${summary.total})`
                    : key === 'AVAILABLE'
                      ? `Available (${summary.available})`
                      : `Booked (${summary.booked})`;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      filter === key
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {summary.booked > 0 ? (
              <button
                type="button"
                onClick={() => setPendingConfirm({ kind: 'RESET_ALL' })}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset All
              </button>
            ) : null}
          </div>
        </section>

        {/* Main Stage */}
        {activeView === 'MAP' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8">
              <SeatGrid
                seats={seats}
                rows={rows}
                cols={cols}
                selectedSeatId={selectedSeatId}
                filter={filter}
                onSelectSeat={handleSelectSeat}
              />
            </div>

            <div className="lg:col-span-4 lg:sticky lg:top-6">
              <SeatInspector
                selectedSeat={selectedSeat}
                studentName={studentName}
                studentId={studentId}
                isSubmitting={false}
                feedback={feedback}
                onStudentNameChange={setStudentName}
                onStudentIdChange={setStudentId}
                onBook={handleBook}
                onCancelRequest={handleCancelRequest}
                onClearFields={() => {
                  setStudentName('');
                  setStudentId('');
                  setFeedback(null);
                }}
              />
            </div>
          </div>
        ) : (
          <BookedRosterTable
            seats={seats}
            onSelectSeat={(seatId) => setSelectedSeatId(seatId)}
            onRequestCancelSeat={(seat) => setPendingConfirm({ kind: 'CANCEL_SEAT', seat })}
            onSwitchToMap={() => setActiveView('MAP')}
          />
        )}
      </main>

      <footer className="max-w-[1280px] w-full mx-auto px-6 py-4 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70">
        <span>Classroom Seat Booking System · 40-Seat Capacity</span>
        <span>Saved locally in browser · Exportable to bookings.csv</span>
      </footer>

      <ConfirmDialog
        open={pendingConfirm !== null}
        title={
          pendingConfirm?.kind === 'RESET_ALL'
            ? 'Reset All Classroom Bookings?'
            : `Cancel Booking for Seat ${pendingConfirm?.seat.seatId ?? ''}?`
        }
        description={
          pendingConfirm?.kind === 'RESET_ALL'
            ? `This will clear all ${summary.booked} active reservation(s) and return all 40 seats to Available.`
            : pendingConfirm?.kind === 'CANCEL_SEAT'
              ? `Student: ${pendingConfirm.seat.studentName}\nUSN / ID: ${pendingConfirm.seat.studentId}\n\nThis seat will become Available for other students.`
              : ''
        }
        confirmLabel={
          pendingConfirm?.kind === 'RESET_ALL' ? 'Clear All Bookings' : 'Confirm Cancellation'
        }
        confirmTone="danger"
        isBusy={false}
        onConfirm={handleConfirmModalAction}
        onClose={() => setPendingConfirm(null)}
      />
    </div>
  );
}
