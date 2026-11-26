// Netlify Function (Lambda-compatible): shared unit status for the Aviera iPad page.
// GET  /.netlify/functions/status            -> { statuses: { "B-10-9": {s:"hold", t:...}, ... }, now }
// POST /.netlify/functions/status  {unit, status, pin}   status: open | hold | sold
// POST /.netlify/functions/status  {reset:true, pin}     clears every mark
const { connectLambda, getStore } = require("@netlify/blobs");
const crypto = require("crypto");

const PIN_SHA256 = process.env.AVIERA_PIN_SHA256 || "__PIN_SHA256__";
const UNIT_RE = /^B-\d{1,2}A?-\d{1,2}A?$/;
const STATUSES = { hold: 1, sold: 1, open: 1 };
const H = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const reply = (code, body) => ({ statusCode: code, headers: H, body: JSON.stringify(body) });
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");

exports.handler = async (event) => {
  connectLambda(event);
  const store = getStore({ name: "aviera-status" });

  if (event.httpMethod === "GET") {
    const { blobs } = await store.list();
    const statuses = {};
    await Promise.all(blobs.map(async (b) => {
      const v = await store.get(b.key, { type: "json" });
      if (v && v.s && v.s !== "open") statuses[b.key] = v;
    }));
    return reply(200, { statuses, now: Date.now() });
  }

  if (event.httpMethod === "POST") {
    let body;
    try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, "base64").toString() : event.body || "{}"); }
    catch (e) { return reply(400, { error: "bad json" }); }
    if (sha(body.pin) !== PIN_SHA256) return reply(403, { error: "pin" });

    if (body.reset === true) {
      const { blobs } = await store.list();
      await Promise.all(blobs.map((b) => store.delete(b.key)));
      return reply(200, { ok: true, reset: blobs.length });
    }
    if (!UNIT_RE.test(body.unit || "") || !STATUSES[body.status]) return reply(400, { error: "bad unit/status" });
    if (body.status === "open") await store.delete(body.unit);
    else await store.setJSON(body.unit, { s: body.status, t: Date.now() });
    return reply(200, { ok: true });
  }

  return reply(405, { error: "method" });
};
