-- V2 has two places per table. The owner confirmed that the hosted booking board is
-- empty before this migration, so legacy pending rows using places 2 and 3 are rejected.
create or replace function public.commit_club_runtime(
  p_club uuid,
  expected_revision bigint,
  next_state jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  committed bigint;
  current_state jsonb;
  conflicting boolean;
  now_ms numeric := extract(epoch from clock_timestamp()) * 1000;
begin
  if next_state->>'club' is distinct from p_club::text
    or (next_state->>'version')::bigint <> expected_revision + 1
    or jsonb_typeof(next_state->'people') <> 'array'
    or next_state->>'schema' <> '1'
  then
    raise exception 'Invalid club state';
  end if;

  select state
    into current_state
    from public.club_runtime
    where club_id = p_club;

  with reqs as (
    select r
      from jsonb_array_elements(
        coalesce(next_state#>'{board,requests}', '[]'::jsonb)
      ) as request(r)
  ),
  parsed as (
    select
      r,
      r->>'id' as request_id,
      r->>'sessionId' as session_id,
      r->>'groupId' as group_id,
      r->>'playerId' as player_id,
      r->>'tableId' as table_id,
      r->>'status' as status,
      case
        when jsonb_typeof(r->'place') = 'number'
          then (r->>'place')::numeric
        else null
      end as place_number,
      case
        when jsonb_typeof(r->'holdUntil') = 'number'
          then (r->>'holdUntil')::numeric
        else null
      end as hold_until,
      r->>'checkedInAt' as checked_in_at
    from reqs
  ),
  marked as (
    select
      parsed.*,
      (
        status = 'confirmed'
        or (
          status in ('offered', 'pending')
          and hold_until is not null
          and hold_until > now_ms
        )
      ) as occupying
    from parsed
  ),
  current_reqs as (
    select r
      from jsonb_array_elements(
        coalesce(current_state#>'{board,requests}', '[]'::jsonb)
      ) as request(r)
  )
  select
    -- One occupying request per physical place.
    exists (
      select 1
      from marked
      where occupying and table_id is not null
      group by session_id, table_id, place_number
      having count(*) > 1
    )
    -- One active place or waiting-list entry per real player and session.
    or exists (
      select 1
      from marked
      where (occupying or status = 'waiting')
        and player_id is not null
        and player_id not like 'partner:%'
      group by session_id, player_id
      having count(*) > 1
    )
    -- Request shape.
    or exists (
      select 1
      from marked
      where
        (table_id is not null and (
          place_number is null or place_number not in (0, 1)
        ))
        or (
          status = 'waiting'
          and (table_id is not null or r->>'place' is not null)
        )
        or (
          status = 'offered'
          and (hold_until is null or hold_until <= 0)
        )
    )
    -- A partner seat belongs to its group and requires one real occupying seat.
    or exists (
      select 1
      from marked partner
      where partner.occupying
        and partner.player_id like 'partner:%'
        and (
          substring(partner.player_id from 9) is distinct from partner.group_id
          or not exists (
            select 1
            from marked primary_seat
            where primary_seat.occupying
              and primary_seat.player_id not like 'partner:%'
              and primary_seat.session_id = partner.session_id
              and primary_seat.group_id = partner.group_id
          )
        )
    )
    or exists (
      select 1
      from marked
      where occupying and player_id like 'partner:%'
      group by session_id, group_id
      having count(*) > 1
    )
    -- Checked-in players cannot become released no-shows.
    or exists (
      select 1
      from marked next_request
      join current_reqs current_request
        on current_request.r->>'id' = next_request.request_id
      where current_request.r->>'checkedInAt' is not null
        and current_request.r->>'status' is distinct from 'released'
        and next_request.status = 'released'
    )
    or exists (
      select 1
      from marked
      where checked_in_at is not null
        and status in ('waiting', 'offered')
    )
    into conflicting;

  if conflicting then
    raise exception 'Conflicting player-place inventory'
      using errcode = '23514';
  end if;

  update public.club_runtime
    set state = next_state,
        revision = expected_revision + 1,
        updated_at = now()
    where club_id = p_club
      and revision = expected_revision
      and state->>'owner' = next_state->>'owner'
    returning revision into committed;

  if committed is null then
    raise exception 'Conflict: refresh and retry the operation'
      using errcode = '40001';
  end if;
  return committed;
end
$$;

revoke all on function public.commit_club_runtime(uuid,bigint,jsonb)
  from public, authenticated;
grant execute on function public.commit_club_runtime(uuid,bigint,jsonb)
  to service_role;
