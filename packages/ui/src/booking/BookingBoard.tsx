import {
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import {
  allowedActions,
  bookingIcs,
  bookingWindow,
  myBookings,
  sessionSeats,
  tableBookingsAvailable,
  waitingPosition,
} from "@tti/domain";
import type {
  ClubState,
  PlaceRequest,
  SessionSeat,
  SessionTable,
} from "@tti/domain";
import { useAsk } from "../AskDialog";

const DEFAULT_VENUE =
  "James Kenneally Sports Hall, Hollyhill Lane, Gurranabraher, Cork, T23 W880";

const dateFormat = new Intl.DateTimeFormat("en-IE", {
  timeZone: "Europe/Dublin",
  weekday: "short",
  day: "numeric",
  month: "short",
});
const eyebrowFormat = new Intl.DateTimeFormat("en-IE", {
  timeZone: "Europe/Dublin",
  weekday: "long",
  day: "numeric",
  month: "short",
});
const timeFormat = new Intl.DateTimeFormat("en-IE", {
  timeZone: "Europe/Dublin",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dayTimeFormat = new Intl.DateTimeFormat("en-IE", {
  timeZone: "Europe/Dublin",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const formatDate = (time: number) =>
  dateFormat.format(time).replaceAll(",", "");
const formatEyebrow = (time: number) =>
  eyebrowFormat.format(time).replaceAll(",", "");
const formatDayTime = (time: number) =>
  dayTimeFormat.format(time).replaceAll(",", "");

const endName = (place: number | null) =>
  place === 0 ? "left end" : "right end";

type BookingAct = (
  type: string,
  data: Record<string, unknown>,
) => Promise<boolean>;

type Selection = {
  table: SessionTable;
  seat: SessionSeat;
  opener: HTMLButtonElement;
};

export function BookingBoard({
  state,
  actor,
  now,
  busy,
  act,
  staff,
  family,
  title,
  sessionId,
  setSessionId,
  staffExtra,
}: {
  state: ClubState;
  actor: string;
  now: number;
  busy: boolean;
  act: BookingAct;
  staff: boolean;
  family: ClubState["people"];
  title: (id: string) => string;
  sessionId: string;
  setSessionId: (id: string) => void;
  staffExtra?: ReactNode;
}) {
  const sessions = state.sessions
    .filter((session) => session.end > now)
    .sort((left, right) => left.start - right.start);
  const bookingsEnabled = state.settings.tableBookingsEnabled !== false;
  const session =
    sessions.find((candidate) => candidate.id === sessionId) ?? sessions[0];
  const familyIds = family.map((person) => person.id);
  const familySet = new Set(familyIds);
  const defaultPlayer = familySet.has(actor) ? actor : (family[0]?.id ?? "");
  const [selection, setSelection] = useState<Selection | null>(null);
  const [player, setPlayer] = useState(defaultPlayer);
  const [partner, setPartner] = useState("");
  const [togetherWith, setTogetherWith] = useState("");
  const [confirmation, setConfirmation] = useState(false);
  const [waitingPlayer, setWaitingPlayer] = useState(defaultPlayer);
  const [cancelRequest, setCancelRequest] = useState("");
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [deskOpen, setDeskOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [alert, setAlert] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const playerSelect = useRef<HTMLSelectElement>(null);
  const doneButton = useRef<HTMLButtonElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const { confirmAction } = useAsk();

  useEffect(() => {
    if (!selection || !dialog.current) return;
    if (!dialog.current.open) dialog.current.showModal();
    requestAnimationFrame(() =>
      confirmation ? doneButton.current?.focus() : playerSelect.current?.focus(),
    );
  }, [selection, confirmation]);

  useEffect(() => {
    if (cancelRequest) requestAnimationFrame(() => keepButton.current?.focus());
  }, [cancelRequest]);

  useEffect(() => {
    setDeskOpen(session ? bookingWindow(session, now).state === "walk_in" : false);
  }, [session?.id]);

  if (!session)
    return (
      <section className="booking-board">
        <h3>Book a table</h3>
        <p className="ops-empty">{bookingsEnabled ? "No upcoming sessions are available. Check again after the timetable is updated." : "Table bookings are temporarily paused."}</p>
      </section>
    );

  const selectedWindow = bookingWindow(session, now);
  const sessionAvailable = tableBookingsAvailable(state, session);
  const plan = sessionSeats(state.board, session, now);
  const mine = (request: PlaceRequest) =>
    familySet.has(request.playerId) || familySet.has(request.requesterId);
  const run = async (
    data: Record<string, unknown>,
    success: string,
  ) => {
    setAlert("");
    setStatus("");
    const saved = await act("booking", data);
    if (saved) setStatus(success);
    else setAlert("Booking change failed. See the message above for details.");
    return saved;
  };
  const closeDialog = () => {
    const opener = selection?.opener;
    if (dialog.current?.open) dialog.current.close();
    setSelection(null);
    setConfirmation(false);
    setPartner("");
    requestAnimationFrame(() => opener?.focus());
  };
  const openSeat = (
    selectedTable: SessionTable,
    seat: SessionSeat,
    opener: HTMLButtonElement,
  ) => {
    setPlayer(defaultPlayer);
    setPartner("");
    setConfirmation(false);
    setSelection({ table: selectedTable, seat, opener });
  };
  const downloadCalendar = () => {
    if (!selection) return;
    const text = bookingIcs(
      {
        uid: `${crypto.randomUUID()}@ttclubs.ie`,
        start: session.start,
        end: session.end,
        summary: "Table practice — Leeside",
        location: session.venue || DEFAULT_VENUE,
        description: `Table ${selection.table.id}, ${endName(selection.seat.place)}`,
      },
      Date.now(),
    );
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/calendar;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `leeside-table-${selection.table.id}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const selectedOtherSeat = selection?.table.seats.find(
    (seat) => seat.place !== selection.seat.place,
  );
  const cancellationAt = session.start - state.settings.cancelHours * 3_600_000;
  const familyBookings = myBookings(state, familyIds, now);
  // Club cancellations and releases sent to this person, shown once until they mark them read.
  const clubCancelled = (state.notices ?? [])
    .filter((n) => n.to === actor && !n.readAt && ["booking_cancelled", "booking_released"].includes(n.kind))
    .flatMap((n) => {
      const request = state.board.requests.find((r) => r.id === n.entity);
      const sess = request && state.sessions.find((x) => x.id === request.sessionId);
      return request && sess && sess.end > now
        ? [{ id: n.id, table: request.tableId, when: `${formatDate(sess.start)} ${timeFormat.format(sess.start)}` }]
        : [];
    });
  // People in the family who already hold a place in this session, so the form can offer the next one.
  const placedHere = new Set(
    state.board.requests
      .filter((r) => r.sessionId === session.id && ["confirmed", "offered", "waiting"].includes(r.status))
      .map((r) => r.playerId),
  );
  const nextPerson = family.find((person) => !placedHere.has(person.id))?.id;
  useEffect(() => {
    setPlayer(nextPerson ?? defaultPlayer);
    setTogetherWith("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection]);
  const waiting = state.board.requests.find(
    (request) =>
      request.sessionId === session.id &&
      request.status === "waiting" &&
      mine(request),
  );
  const confirmed = state.board.requests
    .filter(
      (request) =>
        request.sessionId === session.id &&
        request.status === "confirmed" &&
        request.tableId !== null &&
        request.place !== null,
    )
    .sort(
      (left, right) =>
        (left.tableId ?? 0) - (right.tableId ?? 0) ||
        (left.place ?? 0) - (right.place ?? 0),
    );
  const checkedIn = confirmed.filter((request) => request.checkedInAt).length;
  const firstFreeSeat = plan.tables
    .filter((table) => table.use === "reservable")
    .flatMap((table) =>
      table.seats.filter((seat) => !seat.request).map((seat) => ({ table, seat })),
    )[0];

  return (
    <section className="booking-board" aria-labelledby="booking-board-title">
      <div className="booking-board__heading">
        {!bookingsEnabled && <p role="status" className="ops-notice">Table bookings are temporarily paused. Existing bookings remain available below for permitted cancellation, decline and check-in.</p>}
        <div>
          <p className="booking-board__eyebrow">Table practice</p>
          <h3 id="booking-board-title">Book a table</h3>
          <p>
            Choose one of two ends for the whole session. Free places confirm
            instantly.
          </p>
        </div>
      </div>

      <nav className="booking-board__days" aria-label="Choose a session">
        {sessions.map((candidate) => {
          const candidateWindow = bookingWindow(candidate, now);
          const seats = sessionSeats(state.board, candidate, now);
          const detail =
            candidateWindow.state === "closed"
              ? "Closed"
              : candidateWindow.state === "not_open"
              ? `Opens ${formatDate(candidateWindow.opensAt!)}`
                : `${timeFormat.format(candidate.start)} · ${seats.free} free`;
          return (
            <button
              key={candidate.id}
              type="button"
              aria-pressed={candidate.id === session.id}
              onClick={() => setSessionId(candidate.id)}
            >
              <strong>{formatDate(candidate.start)}</strong>
              <span>{detail}</span>
            </button>
          );
        })}
      </nav>

      <header className="booking-board__session">
        <div>
          <p className="booking-board__eyebrow">
            {formatEyebrow(session.start).toUpperCase()}
          </p>
          {selectedWindow.state === "closed" ? (
            <h4>
              Club closed · {selectedWindow.reason || "Session cancelled"}
            </h4>
          ) : (
            <h4>
              Open session {timeFormat.format(session.start)}–
              {timeFormat.format(session.end)}
            </h4>
          )}
          {selectedWindow.state === "not_open" && (
            <p>
              Bookings open {formatDayTime(selectedWindow.opensAt!)}.
            </p>
          )}
          {selectedWindow.state === "walk_in" && !staff && (
            <p>Walk-ins are taken on the night — ask at the desk.</p>
          )}
        </div>
        <p>
          <strong>{plan.free}</strong> of {plan.total} places free
        </p>
      </header>

      <div className="booking-board__legend" aria-label="Table plan legend">
        {[
          ["open", "Open place"],
          ["booked", "Booked"],
          ["yours", "Yours"],
          ["offered", "Offered to you"],
          ["coaching", "Coaching"],
          ["walk-in", "Walk-in"],
          ["closed", "Closed"],
        ].map(([kind, label]) => (
          <span key={kind}>
            <i className={`booking-board__swatch booking-board__swatch--${kind}`} />
            {label}
          </span>
        ))}
      </div>

      {selectedWindow.state !== "closed" && (
        <div className="booking-board__floor">
          {plan.tables.map((table) => {
            const free = table.seats.filter((seat) => !seat.request).length;
            const tableLabel =
              table.use === "reservable"
                ? free === 0
                  ? "Full"
                  : `${free} free`
                : table.use === "walk_in"
                  ? "Walk-in"
                  : table.use[0].toUpperCase() +
                    table.use.slice(1).replaceAll("_", " ");
            const headerLabel =
              table.use === "coaching"
                ? "Held"
                : table.use === "walk_in"
                  ? "Walk-in"
                  : tableLabel;
            return (
              <article
                className={`booking-board__table booking-board__table--${table.use}`}
                key={table.id}
              >
                <header>
                  <strong>Table {table.id}</strong>
                  <span>{headerLabel}</span>
                </header>
                {table.use !== "reservable" ? (
                  <div className="booking-board__court booking-board__court--single">
                    <span className="booking-board__surface-label">
                      {tableLabel}
                    </span>
                  </div>
                ) : (
                <div className="booking-board__court">
                  {table.seats.map((seat) => {
                    const request = seat.request;
                    const yours = request ? mine(request) : false;
                    const canBook = sessionAvailable &&
                      table.use === "reservable" &&
                      !request &&
                      (selectedWindow.state === "open" ||
                        (selectedWindow.state === "walk_in" && staff));
                    if (canBook)
                      return (
                        <button
                          key={seat.place}
                          type="button"
                          className="booking-board__seat-book"
                          title={`${selectedWindow.state === "walk_in" ? "Walk in" : "Book here"}: table ${table.id}, ${endName(seat.place)}`}
                          aria-label={`${selectedWindow.state === "walk_in" ? "Book as walk-in" : "Book"} table ${table.id}, ${endName(seat.place)}`}
                          onClick={(event) =>
                            openSeat(table, seat, event.currentTarget)
                          }
                        >
                          <span>
                            {selectedWindow.state === "walk_in"
                              ? "Walk-in"
                              : "Book"}
                          </span>
                        </button>
                      );
                    if (
                      table.use === "reservable" &&
                      !request &&
                      selectedWindow.state === "not_open"
                    )
                      return (
                        <button
                          key={seat.place}
                          type="button"
                          disabled
                          aria-label={`Book table ${table.id}, ${endName(seat.place)}`}
                        >
                          <span>Not open</span>
                        </button>
                      );
                    let label =
                      table.use === "reservable"
                        ? selectedWindow.state === "not_open"
                          ? "Not open"
                          : !bookingsEnabled ? "Paused"
                          : selectedWindow.state === "walk_in" && !staff
                            ? "Ask desk"
                            : "Open place"
                        : tableLabel;
                    let kind: string = table.use;
                    if (request) {
                      label =
                        yours && request.status === "offered"
                          ? "Offered"
                          : yours || staff
                            ? request.partnerName || title(request.playerId)
                            : "Booked";
                      kind =
                        yours && request.status === "offered"
                          ? "offered"
                          : yours
                            ? "yours"
                            : "booked";
                    }
                    return (
                      <div
                        className={`booking-board__seat booking-board__seat--${kind}`}
                        key={seat.place}
                      >
                        <span>{label}</span>
                        {yours && <small>Yours</small>}
                      </div>
                    );
                  })}
                </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {sessionAvailable && selectedWindow.state === "open" && plan.free === 0 && (
        <article className="booking-board__full">
          <h4>Session full</h4>
          {waiting ? (
            <p>
              You&apos;re #
              {waitingPosition(state.board, session.id, waiting.id)} on the
              waiting list.
            </p>
          ) : (
            <form
              aria-label="Join the waiting list"
              onSubmit={async (event) => {
                event.preventDefault();
                await run(
                  {
                    session: session.id,
                    action: {
                      type: "wait",
                      id: crypto.randomUUID(),
                      playerId: waitingPlayer,
                    },
                  },
                  "Joined the waiting list.",
                );
              }}
            >
              <label>
                Player
                <select
                  aria-label="Player"
                  value={waitingPlayer}
                  onChange={(event) => setWaitingPlayer(event.target.value)}
                >
                  {family.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </select>
              </label>
              <button disabled={busy || !waitingPlayer}>
                Join the waiting list
              </button>
            </form>
          )}
        </article>
      )}

      <div className="booking-board__panels">
        <section>
          <h4>My bookings</h4>
          {familyBookings.length === 0 && (
            <p className="ops-empty">Nothing booked yet. Tap Book on an open table.</p>
          )}
          {clubCancelled.map((item) => (
            <p key={item.id} className="ops-notice" role="status">
              The club cancelled your place at Table {item.table} on {item.when}.{" "}
              <button type="button" onClick={() => void act("read_notice", { notice: item.id })}>Got it</button>
            </p>
          ))}
          {familyBookings.map(({ request, session: bookedSession }) => {
            const actions = allowedActions(
              request,
              bookedSession,
              { staff, mine: true },
              now,
              state.settings.cancelHours,
            );
            const groupPartner = state.board.requests.find(
              (candidate) =>
                candidate.groupId === request.groupId &&
                candidate.partnerName,
            )?.partnerName;
            return (
              <article className="booking-board__booking" key={request.id}>
                <div>
                  <strong>{formatDayTime(bookedSession.start)}</strong>
                  <span>
                    {request.tableId
                      ? `Table ${request.tableId} · ${endName(request.place)}`
                      : "Waiting list"}
                    {groupPartner ? ` · with ${groupPartner}` : ""} ·{" "}
                    {request.status}
                  </span>
                </div>
                {cancelRequest === request.id ? (
                  <div className="booking-board__cancel-confirm">
                    <p>
                      Cancel your place on{" "}
                      {formatDate(bookedSession.start)}?
                    </p>
                    <button
                      ref={keepButton}
                      type="button"
                      className="booking-board__button--secondary"
                      onClick={() => setCancelRequest("")}
                    >
                      Keep booking
                    </button>
                    <button
                      type="button"
                      className="booking-board__button--danger"
                      onClick={async () => {
                        if (
                          await run(
                            {
                              session: bookedSession.id,
                              action: { type: "cancel", id: request.id },
                            },
                            `Cancelled Table ${request.tableId}, ${endName(request.place)}.`,
                          )
                        )
                          setCancelRequest("");
                      }}
                    >
                      Cancel place
                    </button>
                  </div>
                ) : (
                  <>
                    {actions.cancel && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => setCancelRequest(request.id)}
                      >
                        Cancel
                      </button>
                    )}
                    {actions.cancelBy && actions.cancel && !staff && (
                      <small>
                        Cancel by {formatDayTime(actions.cancelBy)}
                      </small>
                    )}
                    {actions.cancelClosedReason && (
                      <small>{actions.cancelClosedReason}</small>
                    )}
                    {actions.checkIn ? (
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() =>
                          void run(
                            {
                              session: bookedSession.id,
                              action: { type: "checkin", id: request.id },
                            },
                            `Checked in for Table ${request.tableId}.`,
                          )
                        }
                      >
                        Check in
                      </button>
                    ) : (
                      actions.checkInOpensAt && (
                        <small>
                          Check-in opens{" "}
                          {timeFormat.format(actions.checkInOpensAt)}
                        </small>
                      )
                    )}
                    {tableBookingsAvailable(state, bookedSession) && actions.accept && (
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() =>
                          void run(
                            {
                              session: bookedSession.id,
                              action: { type: "accept", id: request.id },
                            },
                            "Offer accepted.",
                          )
                        }
                      >
                        Accept
                      </button>
                    )}
                    {actions.decline && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() =>
                          void run(
                            {
                              session: bookedSession.id,
                              action: { type: "decline", id: request.id },
                            },
                            "Offer declined.",
                          )
                        }
                      >
                        Decline
                      </button>
                    )}
                    {actions.offerEndsAt && (
                      <small>
                        Offer ends {timeFormat.format(actions.offerEndsAt)}
                      </small>
                    )}
                  </>
                )}
              </article>
            );
          })}
        </section>
        <section>
          <h4>Booking rules</h4>
          <ul>
            <li>Two places per table for the whole session.</li>
            <li>One place per person per session.</li>
            <li>Bookings open 14 days ahead and confirm instantly.</li>
            <li>Cancel at least 2 hours before the start.</li>
            <li>Check in from 1 hour before the start.</li>
            <li>Unchecked places may be released 10 minutes after the start.</li>
            <li>Walk-ins are first come, first served.</li>
            <li>The club is closed on public holidays.</li>
          </ul>
        </section>
      </div>

      <div className="booking-board__live" role="status" aria-live="polite">
        {status}
      </div>
      {alert && <p role="alert">{alert}</p>}

      {staff && (
        <section className="booking-board__staff">
          <h4>Staff tools</h4>
          <button
            type="button"
            className="booking-board__desk-toggle"
            aria-expanded={deskOpen}
            aria-controls="booking-session-desk"
            onClick={() => setDeskOpen((open) => !open)}
          >
            {deskOpen ? "Hide session desk" : "Show session desk"}
          </button>
          <section id="booking-session-desk" className="booking-board__desk" hidden={!deskOpen}>
            <p>
              Booked {confirmed.length} · Checked in {checkedIn} · Not checked in{" "}
              {confirmed.length - checkedIn} · Free {plan.free}
            </p>
            {sessionAvailable && selectedWindow.state === "walk_in" &&
              (firstFreeSeat ? (
                <button
                  type="button"
                  onClick={(event) =>
                    openSeat(
                      firstFreeSeat.table,
                      firstFreeSeat.seat,
                      event.currentTarget,
                    )
                  }
                >
                  Add a walk-in
                </button>
              ) : (
                <button type="button" disabled>
                  No free places
                </button>
              ))}
            {confirmed.map((request) => {
              const actions = allowedActions(
                request,
                session,
                { staff: true, mine: mine(request) },
                now,
                state.settings.cancelHours,
              );
              return (
                <article className="booking-board__desk-row" key={request.id}>
                  <div>
                    <strong>
                      Table {request.tableId} · {endName(request.place)} ·{" "}
                      {request.partnerName || title(request.playerId)}
                    </strong>
                    <small>
                      {request.checkedInAt
                        ? `Checked in ${timeFormat.format(request.checkedInAt)}`
                        : "Not checked in"}
                    </small>
                  </div>
                  {actions.checkIn && (
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          {
                            session: session.id,
                            action: { type: "checkin", id: request.id },
                          },
                          "Player checked in.",
                        )
                      }
                    >
                      Check in
                    </button>
                  )}
                  {actions.release ? (
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          await confirmAction({
                            title: "Release no-show",
                            message: `Release ${request.partnerName || title(request.playerId)} from Table ${request.tableId}?`,
                            confirmLabel: "Release no-show",
                            cancelLabel: "Keep place",
                            destructive: true,
                          })
                        )
                          void run(
                            {
                              session: session.id,
                              action: { type: "release", id: request.id },
                            },
                            "Unchecked place released.",
                          );
                      }}
                    >
                      Release no-show
                    </button>
                  ) : (
                    actions.releaseFrom && (
                      <small>
                        Release from {timeFormat.format(actions.releaseFrom)}
                      </small>
                    )
                  )}
                </article>
              );
            })}
          </section>
          <button
            type="button"
            className="booking-board__layout-toggle"
            aria-expanded={layoutOpen}
            aria-controls="booking-table-layout"
            onClick={() => setLayoutOpen((open) => !open)}
          >
            {layoutOpen ? "Hide table layout" : "Edit table layout"}
          </button>
          <div
            id="booking-table-layout"
            className="booking-board__staff-tables"
            hidden={!layoutOpen}
          >
            {plan.tables.map((table) => (
              <label key={table.id}>
                Table {table.id} allocation
                <select
                  aria-label={`Table ${table.id} allocation`}
                  disabled={busy}
                  value={table.use}
                  onChange={(event) =>
                    void run(
                      {
                        session: session.id,
                        action: {
                          type: "table",
                          tableId: table.id,
                          use: event.target.value,
                        },
                      },
                      `Updated Table ${table.id}.`,
                    )
                  }
                >
                  {["reservable", "coaching", "walk_in", "closed"].map(
                    (value) => (
                      <option key={value} value={value}>
                        {value.replaceAll("_", " ")}
                      </option>
                    ),
                  )}
                </select>
              </label>
            ))}
          </div>
          {state.board.requests
            .filter(
              (request) =>
                request.sessionId === session.id &&
                ["confirmed", "offered", "waiting"].includes(request.status),
            )
            .map((request) => {
              const actions = allowedActions(
                request,
                session,
                { staff: true, mine: mine(request) },
                now,
                state.settings.cancelHours,
              );
              return (
                <article className="booking-board__staff-row" key={request.id}>
                  <span>
                    {title(request.playerId)} ·{" "}
                    {request.tableId
                      ? `Table ${request.tableId}, ${endName(request.place)}`
                      : "waiting list"}{" "}
                    · {request.status}
                  </span>
                  {actions.checkIn && (
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          {
                            session: session.id,
                            action: { type: "checkin", id: request.id },
                          },
                          "Player checked in.",
                        )
                      }
                    >
                      Check in
                    </button>
                  )}
                  {actions.release && (
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          {
                            session: session.id,
                            action: { type: "release", id: request.id },
                          },
                          "Unchecked place released.",
                        )
                      }
                    >
                      Release (not checked in)
                    </button>
                  )}
                  {actions.cancel && (
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          {
                            session: session.id,
                            action: { type: "cancel", id: request.id },
                          },
                          "Booking cancelled by staff.",
                        )
                      }
                    >
                      Cancel place
                    </button>
                  )}
                  {actions.move && (
                    <select
                      aria-label={`Move ${title(request.playerId)}`}
                      disabled={busy}
                      value=""
                      onChange={(event) => {
                        const [tableId, place] = event.target.value
                          .split(":")
                          .map(Number);
                        void run(
                          {
                            session: session.id,
                            action: {
                              type: "move",
                              id: request.id,
                              tableId,
                              place,
                            },
                          },
                          "Booking moved.",
                        );
                      }}
                    >
                      <option value="">Move to…</option>
                      {plan.tables
                        .filter((table) => table.use === "reservable")
                        .flatMap((table) =>
                          table.seats
                            .filter((seat) => !seat.request)
                            .map((seat) => (
                              <option
                                key={`${table.id}:${seat.place}`}
                                value={`${table.id}:${seat.place}`}
                              >
                                Table {table.id}, {endName(seat.place)}
                              </option>
                            )),
                        )}
                    </select>
                  )}
                </article>
              );
            })}
          {staffExtra}
        </section>
      )}

      <dialog
        ref={dialog}
        className="booking-board__dialog"
        aria-modal="true"
        aria-labelledby="booking-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
      >
        {selection && (
          <>
            {!bookingsEnabled && <p role="status">Table bookings are temporarily paused. Close this dialog to view existing bookings.</p>}
            <header>
              <h4 id="booking-dialog-title">
                {confirmation ? "Booking confirmed" : "Book a table"}
              </h4>
              <button type="button" onClick={closeDialog}>
                Close
              </button>
            </header>
            {confirmation ? (
              <div className="booking-board__confirmation">
                <p>
                  Booked: Table {selection.table.id} ·{" "}
                  {endName(selection.seat.place)} ·{" "}
                  {formatDate(session.start)}{" "}
                  {timeFormat.format(session.start)}–
                  {timeFormat.format(session.end)}
                  {partner ? ` · with ${partner}` : ""}
                </p>
                <button
                  type="button"
                  className="booking-board__button--secondary"
                  onClick={downloadCalendar}
                >
                  Add to calendar
                </button>
                <button
                  ref={doneButton}
                  type="button"
                  className="booking-board__button--primary"
                  onClick={closeDialog}
                >
                  Done
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (event) => {
                  event.preventDefault();
                  const saved = await run(
                    {
                      session: session.id,
                      action: {
                        type: "request",
                        playerId: player,
                        tableId: selection.table.id,
                        place: selection.seat.place,
                        partnerName: togetherWith ? null : partner.trim() || null,
                        togetherWith: togetherWith || null,
                        ...(selectedWindow.state === "walk_in"
                          ? { walkIn: true }
                          : {}),
                      },
                    },
                    `Booked Table ${selection.table.id}, ${endName(selection.seat.place)}.`,
                  );
                  if (saved) setConfirmation(true);
                }}
              >
                <p>
                  Table {selection.table.id} · {endName(selection.seat.place)} ·{" "}
                  {formatDate(session.start)}{" "}
                  {timeFormat.format(session.start)}
                </p>
                <label>
                  Player
                  <select
                    aria-label="Player"
                    ref={playerSelect}
                    value={player}
                    onChange={(event) => setPlayer(event.target.value)}
                  >
                    {family.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.name}
                      </option>
                    ))}
                  </select>
                </label>
                {family.length > 1 && (
                  <label>
                    Also playing at this table
                    <select
                      aria-label="Also playing at this table"
                      value={togetherWith}
                      onChange={(event) => setTogetherWith(event.target.value)}
                    >
                      <option value="">No one else: one place only</option>
                      {family
                        .filter((person) => person.id !== player)
                        .map((person) => (
                          <option key={person.id} value={person.id} disabled={placedHere.has(person.id)}>
                            {person.name}{placedHere.has(person.id) ? " (already has a place here)" : ""}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                {!selectedOtherSeat?.request && !togetherWith && (
                  <label>
                    Partner&apos;s name (takes the other end)
                    <input
                      value={partner}
                      onChange={(event) => setPartner(event.target.value)}
                    />
                  </label>
                )}
                <p>
                  You can cancel until{" "}
                  {formatDayTime(cancellationAt)}. After that, ask a
                  maintainer.
                </p>
                <div>
                  <button
                    type="button"
                    className="booking-board__button--secondary"
                    onClick={closeDialog}
                  >
                    Cancel
                  </button>
                  <button
                    className="booking-board__button--primary"
                    disabled={busy || !player || !sessionAvailable}
                  >
                    {selectedWindow.state === "walk_in"
                      ? "Book as walk-in"
                      : togetherWith ? "Book both places" : "Book place"}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
