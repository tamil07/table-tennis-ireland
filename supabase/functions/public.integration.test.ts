import { demoClub } from '../../packages/domain/src/operations-demo.ts';
function assert(value: unknown, message: string) { if (!value) throw new Error(message); }
Deno.test('public content and feeds exclude members, private notes and requester identities', async () => {
  const state = demoClub(); state.notes.push({ id: 'secret', player: 'demo-junior', author: 'demo-coach', body: 'PRIVATE-COACHING-BODY' }); state.pages.push({ id: 'news', title: 'Club news', body: '<script>Plain text, never executable</script>', kind: 'news', published: true, event: '' });
  delete (state as Partial<typeof state>).publicHolidays;
  const fake = Deno.serve({ hostname: '127.0.0.1', port: 0, onListen() {} }, request => { const url = new URL(request.url); if (url.pathname === '/rest/v1/club_runtime') return Response.json({ state }); if (url.pathname === '/rest/v1/rpc/club_for_join') return Response.json({ id: state.club, name: state.name }); return new Response('Not found', { status: 404 }); });
  Deno.env.set('SUPABASE_URL', `http://127.0.0.1:${fake.addr.port}`); Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'test-service-key'); Deno.env.set('TTI_FUNCTION_PORT', '0');
  const { server } = await import('./club-public/index.ts'); const endpoint = `http://127.0.0.1:${server.addr.port}`;
  try {
    for (const format of ['', '&format=rss', '&format=atom', '&format=ics']) { const response = await fetch(`${endpoint}?club=${state.club}${format}`); const body = await response.text(); assert(response.ok, 'Public projection failed'); assert(!body.includes('PRIVATE-COACHING-BODY') && !body.includes('@example.invalid') && !body.includes('demo-junior'), 'Private data leaked through public projection'); if (format.includes('rss')) assert(!body.includes('<script>') && body.includes('&lt;script&gt;'), 'RSS did not escape plain text'); if (format.includes('atom')) { assert(response.headers.get('content-type') === 'application/atom+xml; charset=utf-8', 'Atom content type missing'); assert(body.includes('xmlns="http://www.w3.org/2005/Atom"') && body.includes('&lt;script&gt;') && body.includes('#published-news'), 'Atom feed fields or escaping missing'); } }
    assert(state.publicHolidays === undefined && state.version === 0, 'Public reads modified saved legacy state');
    const statusUrl = `${endpoint}?club=${state.club}`;
    const enabled = await fetch(statusUrl);
    assert((await enabled.json()).tableBookingsEnabled === true, 'Missing flag must default to enabled');
    state.settings.tableBookingsEnabled = false;
    const paused = await fetch(statusUrl);
    assert(paused.headers.get('cache-control') === 'no-store', 'Public availability could be cached');
    assert((await paused.json()).tableBookingsEnabled === false, 'Public pause status missing');
    state.settings.tableBookingsEnabled = true;
    assert((await (await fetch(statusUrl)).json()).tableBookingsEnabled === true, 'Public re-enable status missing');
    const event = { name: 'Published event', session: '', external: true, format: 'round_robin' as const, teams: [], delegates: [], state: 'published' as const, bestOf: 5, winPoints: 2, lossPoints: 1, source: '' };
    state.events.push({ ...event, id: 'past', date: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10) }, { ...event, id: 'future', date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10) });
    state.settings.features = { calendar: false, eventArchive: true };
    let independent = await (await fetch(statusUrl)).json();
    assert(independent.events.length === 1 && independent.events[0].id === 'past', 'Archive wrongly depends on public-calendar availability');
    state.settings.features = { calendar: true, eventArchive: false };
    independent = await (await fetch(statusUrl)).json();
    assert(independent.events.length === 1 && independent.events[0].id === 'future', 'Paused archive still exposed past published events');
    state.settings.features = { news: false, calendar: false, eventArchive: false, applications: false };
    state.settings.memberAppUrl = 'https://app.example.invalid';
    state.settings.memberAppReady = false;
    let projection = await (await fetch(statusUrl)).json();
    assert(projection.features.news === false && projection.features.applications === false && projection.pages.length === 0 && projection.sessions.length === 0, 'Disabled public features still projected content');
    assert(projection.memberAppUrl === null, 'Unconfirmed app release displaced embedded workspace');
    for (const format of ['rss', 'atom', 'ics']) { const response = await fetch(`${statusUrl}&format=${format}`); assert(response.status === 404, 'Disabled feed remained available'); await response.text(); }
    state.settings.memberAppReady = true;
    projection = await (await fetch(statusUrl)).json();
    assert(projection.memberAppUrl === 'https://app.example.invalid', 'Confirmed app link not projected');
    assert(state.pages.length === 1 && state.sessions.length > 0, 'Feature toggle deleted data');
    const join = await fetch(`${endpoint}?join=LEESIDE`); assert((await join.json()).id === state.club, 'Join lookup missing');
    const invalid = await fetch(endpoint, { method: 'POST' }); assert(invalid.status === 405, 'Public endpoint accepted writes'); await invalid.text();
  } finally { await server.shutdown(); await fake.shutdown(); }
});
