import { useMemo, useState } from "react";
import { occupiesPlace, sessionSeats, tableBookingsAvailable } from "@tti/domain";
import type { ClubState } from "@tti/domain";

export function RescheduleBookingForm({
  state,
  now,
  busy,
  title,
  act,
}: {
  state: ClubState;
  now: number;
  busy: boolean;
  title: (id: string) => string;
  act: (type: string, data: Record<string, unknown>) => Promise<boolean>;
}) {
  const bookings = state.board.requests.filter((request) =>
    occupiesPlace(request, now),
  );
  const [booking, setBooking] = useState(bookings[0]?.id ?? "");
  const original = bookings.find((request) => request.id === booking);
  const sessions = state.sessions.filter(
    (session) =>
      tableBookingsAvailable(state, session) &&
      session.end > now &&
      session.id !== original?.sessionId,
  );
  const [sessionId, setSessionId] = useState(sessions[0]?.id ?? "");
  const [place, setPlace] = useState("");
  const [reason, setReason] = useState("");
  const session =
    sessions.find((candidate) => candidate.id === sessionId) ?? sessions[0];
  const places = useMemo(
    () =>
      session
        ? sessionSeats(state.board, session, now).tables.flatMap((table) =>
            table.use === "reservable"
              ? table.seats
                  .filter((seat) => !seat.request)
                  .map((seat) => ({
                    value: `${table.id}:${seat.place}`,
                    label: `Table ${table.id} · ${seat.place === 0 ? "left" : "right"} end`,
                  }))
              : [],
          )
        : [],
    [state.board, session, now],
  );
  const selectedPlace = places.some((candidate) => candidate.value === place)
    ? place
    : (places[0]?.value ?? "");

  return (
    <form
      className="ops-form mt-4 grid gap-3 border-t border-ops-line py-5 lg:grid-cols-2"
      aria-label="Move a booking to another session"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!session || !selectedPlace) return;
        const [table, zeroBasedPlace] = selectedPlace.split(":").map(Number);
        if (
          await act("reschedule_booking", {
            booking,
            session: session.id,
            table,
            place: zeroBasedPlace + 1,
            reason,
          })
        ) {
          setPlace("");
          setReason("");
        }
      }}
    >
      <h4 className="m-0 text-base font-semibold lg:col-span-2">
        Move a booking to another session
      </h4>
      <label>
        Original reservation
        <select value={booking} onChange={(event) => setBooking(event.target.value)}>
          {bookings.map((request) => (
            <option key={request.id} value={request.id}>
              {title(request.playerId)} ·{" "}
              {state.sessions.find((item) => item.id === request.sessionId)?.label} ·
              Table {request.tableId}
            </option>
          ))}
        </select>
      </label>
      <label>
        New session
        <select
          value={session?.id ?? ""}
          onChange={(event) => {
            setSessionId(event.target.value);
            setPlace("");
          }}
        >
          {sessions.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        New place
        <select
          value={selectedPlace}
          disabled={places.length === 0}
          onChange={(event) => setPlace(event.target.value)}
        >
          {places.map((candidate) => (
            <option key={candidate.value} value={candidate.value}>
              {candidate.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Rescheduling reason
        <input
          value={reason}
          required
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      {places.length === 0 && <p>No free places in that session</p>}
      {state.settings.tableBookingsEnabled === false && <p>Table bookings are temporarily paused. Rescheduling is unavailable.</p>}
      <button disabled={busy || !booking || !session || !selectedPlace || state.settings.tableBookingsEnabled === false}>
        {busy ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
