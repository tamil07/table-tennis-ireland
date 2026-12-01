-- Isolated plain Postgres tests; no live account or hosted endpoint required.
begin;
insert into public.clubs(id,slug,name,county,public_join_code) values ('80000000-0000-4000-8000-000000000001','runtime-test','Runtime test','Cork','RUNTIME-TEST');
insert into public.club_runtime(club_id,state) values ('80000000-0000-4000-8000-000000000001','{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":0,"owner":"owner","people":[]}');
set local role authenticated;
do $$ begin
  begin perform state from public.club_runtime; raise exception 'Authenticated raw read was allowed'; exception when insufficient_privilege then null; end;
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',0,'{}'); raise exception 'Authenticated state write was allowed'; exception when insufficient_privilege then null; end;
  begin perform public.reserve_club_email(current_date,1); raise exception 'Authenticated mail-budget write was allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role service_role;
select public.commit_club_runtime('80000000-0000-4000-8000-000000000001',0,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":1,"owner":"owner","people":[]}');
do $$ begin
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',0,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":1,"owner":"owner","people":[]}'); raise exception 'Stale revision was accepted'; exception when serialization_failure then null; end;
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"attacker","people":[]}'); raise exception 'Owner was replaced'; exception when serialization_failure then null; end;
end $$;

-- Occupying seat duplicate.
do $$ begin
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"a","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"confirmed"},{"id":"b","sessionId":"s","playerId":"p2","tableId":1,"place":0,"status":"confirmed"}]}}'); raise exception 'Duplicate seat was accepted'; exception when check_violation then null; end;
end $$;
-- Player duplicate across an occupying seat and the waiting list.
do $$ begin
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"a","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"confirmed"},{"id":"b","sessionId":"s","playerId":"p1","tableId":null,"place":null,"status":"waiting"}]}}'); raise exception 'Duplicate player was accepted'; exception when check_violation then null; end;
end $$;
-- V2 shape: only places 0 and 1, including legacy pending rows.
do $$ begin
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"a","sessionId":"s","playerId":"p1","tableId":1,"place":2,"status":"pending","holdUntil":9999999999999}]}}'); raise exception 'Legacy place 2 was accepted'; exception when check_violation then null; end;
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"a","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"waiting"}]}}'); raise exception 'Waiting row with a seat was accepted'; exception when check_violation then null; end;
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"a","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"offered","holdUntil":null}]}}'); raise exception 'Offer without a hold was accepted'; exception when check_violation then null; end;
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"a","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"offered","holdUntil":0}]}}'); raise exception 'Offer with a zero hold was accepted'; exception when check_violation then null; end;
end $$;
-- Partner integrity: matching group, a real primary seat and at most one partner.
do $$ begin
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"g","groupId":"g","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"confirmed"},{"id":"gp","groupId":"g","sessionId":"s","playerId":"partner:wrong","tableId":1,"place":1,"status":"confirmed"}]}}'); raise exception 'Mismatched partner group was accepted'; exception when check_violation then null; end;
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"gp","groupId":"g","sessionId":"s","playerId":"partner:g","tableId":1,"place":1,"status":"confirmed"}]}}'); raise exception 'Orphan partner was accepted'; exception when check_violation then null; end;
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"g","groupId":"g","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"confirmed"},{"id":"gp1","groupId":"g","sessionId":"s","playerId":"partner:g","tableId":1,"place":1,"status":"confirmed"},{"id":"gp2","groupId":"g","sessionId":"s","playerId":"partner:g","tableId":2,"place":0,"status":"confirmed"}]}}'); raise exception 'Second partner seat was accepted'; exception when check_violation then null; end;
end $$;

-- A valid partnered booking commits.
select public.commit_club_runtime('80000000-0000-4000-8000-000000000001',1,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":2,"owner":"owner","people":[],"board":{"requests":[{"id":"g","groupId":"g","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"confirmed","checkedInAt":null},{"id":"gp","groupId":"g","sessionId":"s","playerId":"partner:g","tableId":1,"place":1,"status":"confirmed","checkedInAt":null}]}}');
-- A waiting player and a different confirmed player commit.
select public.commit_club_runtime('80000000-0000-4000-8000-000000000001',2,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":3,"owner":"owner","people":[],"board":{"requests":[{"id":"a","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"confirmed","checkedInAt":null},{"id":"b","sessionId":"s","playerId":"p2","tableId":null,"place":null,"status":"waiting","checkedInAt":null}]}}');
-- An expired offer does not occupy its old seat.
select public.commit_club_runtime('80000000-0000-4000-8000-000000000001',3,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":4,"owner":"owner","people":[],"board":{"requests":[{"id":"a","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"confirmed","checkedInAt":null},{"id":"b","sessionId":"s","playerId":"p2","tableId":1,"place":0,"status":"offered","holdUntil":1,"checkedInAt":null}]}}');
-- Released and cancelled rows both free their old seat.
select public.commit_club_runtime('80000000-0000-4000-8000-000000000001',4,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":5,"owner":"owner","people":[],"board":{"requests":[{"id":"a","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"confirmed","checkedInAt":null},{"id":"b","sessionId":"s","playerId":"p2","tableId":1,"place":0,"status":"released","checkedInAt":null},{"id":"c","sessionId":"s","playerId":"p3","tableId":1,"place":0,"status":"cancelled","checkedInAt":null}]}}');
-- A checked-in confirmed seat commits.
select public.commit_club_runtime('80000000-0000-4000-8000-000000000001',5,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":6,"owner":"owner","people":[],"board":{"requests":[{"id":"checked","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"confirmed","checkedInAt":123}]}}');

-- Checked-in state cannot become released, and waiting/offered rows cannot be checked in.
do $$ begin
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',6,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":7,"owner":"owner","people":[],"board":{"requests":[{"id":"checked","sessionId":"s","playerId":"p1","tableId":1,"place":0,"status":"released","checkedInAt":123}]}}'); raise exception 'Checked-in seat was released'; exception when check_violation then null; end;
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',6,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":7,"owner":"owner","people":[],"board":{"requests":[{"id":"waiting","sessionId":"s","playerId":"p2","tableId":null,"place":null,"status":"waiting","checkedInAt":123}]}}'); raise exception 'Checked-in waiting row was accepted'; exception when check_violation then null; end;
  begin perform public.commit_club_runtime('80000000-0000-4000-8000-000000000001',6,'{"club":"80000000-0000-4000-8000-000000000001","schema":1,"version":7,"owner":"owner","people":[],"board":{"requests":[{"id":"offered","sessionId":"s","playerId":"p2","tableId":2,"place":0,"status":"offered","holdUntil":9999999999999,"checkedInAt":123}]}}'); raise exception 'Checked-in offered row was accepted'; exception when check_violation then null; end;
  if (select revision from public.club_runtime where club_id='80000000-0000-4000-8000-000000000001') <> 6 then raise exception 'Failed commits modified the row'; end if;
  if not public.reserve_club_email(current_date,1) then raise exception 'First budget reservation denied'; end if;
  if public.reserve_club_email(current_date,1) then raise exception 'Daily budget exceeded'; end if;
  if (select count(*) from public.club_runtime_members where club_id='80000000-0000-4000-8000-000000000001' and user_id='owner') <> 1 then raise exception 'Identity directory not derived'; end if;
end $$;
reset role;
rollback;
