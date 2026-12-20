const { Redis } = require('@upstash/redis');
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
});
const COLS = ['trucks', 'drivers', 'orders', 'costs'];
const DRIVER_FIELDS = ['status', 'startedAt', 'loadedBags', 'loadedAt', 'unloadedBags', 'unloadedAt', 'km', 'exp'];
const all = async (c) => Object.values((await redis.hgetall(c)) || {});

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const { action, auth, col, id, data } = req.body || {};
  try {
    if (action === 'names') {
      return res.json({ drivers: (await all('drivers')).map((d) => ({ id: d.id, name: d.name })) });
    }
    let role = null;
    if (auth && auth.role === 'admin') {
      if (!process.env.ADMIN_PASSWORD || auth.password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ error: 'auth' });
      role = 'admin';
    } else if (auth && auth.role === 'driver') {
      const d = await redis.hget('drivers', String(auth.id));
      if (!d || String(d.pin) !== String(auth.pin)) return res.status(401).json({ error: 'auth' });
      role = 'driver';
    } else {
      return res.status(401).json({ error: 'auth' });
    }
    if (action === 'login') return res.json({ ok: true });

    if (action === 'list') {
      if (role === 'admin') {
        const out = {};
        for (const c of COLS) out[c] = await all(c);
        return res.json(out);
      }
      const me = await redis.hget('drivers', String(auth.id));
      return res.json({
        trucks: await all('trucks'),
        drivers: [{ id: me.id, name: me.name }],
        orders: (await all('orders')).filter((o) => o.driverId === auth.id),
        costs: [],
      });
    }

    if (!COLS.includes(col)) return res.status(400).json({ error: 'col' });

    if (action === 'set') {
      if (!data || typeof data.id !== 'string' || data.id.length > 64) return res.status(400).json({ error: 'data' });
      if (role === 'admin') {
        await redis.hset(col, { [data.id]: data });
        return res.json({ ok: true });
      }
      if (col !== 'orders') return res.status(403).json({ error: 'forbidden' });
      const existing = await redis.hget('orders', data.id);
      if (!existing || existing.driverId !== auth.id) return res.status(403).json({ error: 'forbidden' });
      const merged = { ...existing };
      for (const f of DRIVER_FIELDS) if (f in data) merged[f] = data[f];
      await redis.hset('orders', { [data.id]: merged });
      return res.json({ ok: true });
    }

    if (action === 'del') {
      if (role !== 'admin' || typeof id !== 'string') return res.status(403).json({ error: 'forbidden' });
      await redis.hdel(col, id);
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'action' });
  } catch (e) {
    return res.status(500).json({ error: 'server' });
  }
};
