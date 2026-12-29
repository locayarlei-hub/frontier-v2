window.FRONTIER_CONFIG = { SUPABASE_URL: 'https://db.invalid', SUPABASE_ANON_KEY: 'simulated' };
const U = { id: 'uid-1', email: 'fake@frontier.test', user_metadata: { display_name: 'Teste' } };
const read = () => JSON.parse(localStorage.getItem('db') || '{}');
let writes = [];
window.calls = writes;
window.fault = null;
const faultFor = (table, op) => {
  const f = window.fault;
  if (!f || f.table !== table || (f.op && f.op !== op)) return null;
  if (f.skip) {
    f.skip--;
    return null;
  }
  if (!f.repeat) window.fault = null;
  return f;
};
async function saveRows(table, op, rows) {
  const items = Array.isArray(rows) ? rows : [rows];
  writes.push({ table, op, ids: items.map((v) => v.id) });
  const f = faultFor(table, op);
  if (f?.pause)
    await new Promise((resolve) => {
      window.resumeWrite = resolve;
    });
  if (f?.throw) throw new TypeError('Failed to fetch');
  const error = f?.error || (f?.after ? { code: '', message: 'TypeError: Failed to fetch' } : null);
  if (error && !f?.after) return { error };
  if (f?.noop) return { data: [], error: null };
  const db = read(),
    ids = items.map((x) => x.id);
  if (
    op === 'upsert' &&
    items.some((x) => x.user_id !== U.id || !x.payload || x.id !== x.payload.id || !x.updated_at)
  )
    throw Error('invalid row');
  db[table] = [
    ...(op === 'upsert' ? items : []),
    ...(db[table] || []).filter((x) => !ids.includes(x.id)),
  ];
  localStorage.setItem('db', JSON.stringify(db));
  return { data: items, error };
}
const query = (promise) => ({ then: (...a) => promise.then(...a), select: () => promise });
window.supabase = {
  createClient: () => ({
    auth: { onAuthStateChange() {}, getSession: async () => ({ data: { session: { user: U } } }) },
    from: (table) => ({
      select: () => ({
        order: async () => ({ data: read()[table] || [], error: null }),
        eq: () => ({
          in: async (k, ids) =>
            window.failRead
              ? { error: { message: 'Failed to fetch' } }
              : { data: (read()[table] || []).filter((x) => ids.includes(x[k])), error: null },
        }),
      }),
      upsert: (rows) => query(saveRows(table, 'upsert', rows)),
      delete: () => ({ eq: (k, id) => query(saveRows(table, 'delete', [{ id }])) }),
    }),
  }),
};
