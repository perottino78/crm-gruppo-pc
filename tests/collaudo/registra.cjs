/* eslint-disable */
// Solo collaudo: sostituisce sessione (cookie) e cache di Next per eseguire le Server Actions fuori da Next.
// L'utente simulato si imposta con globalThis.__utente.
// Solo collaudo locale: le rotte admin vogliono SEED_SECRET (in produzione la chiave sta solo su Vercel).
process.env.SEED_SECRET = process.env.SEED_SECRET || "gpc-2026-seed-x7f2";
const Module = require("module");
const path = require("path");
const stubAuth = path.join(__dirname, "stub-auth.cjs");
const stubCache = path.join(__dirname, "stub-cache.cjs");
const orig = Module._resolveFilename;
Module._resolveFilename = function (req, parent, ...rest) {
  if (req === "next/cache") return stubCache;
  const r = orig.call(this, req, parent, ...rest);
  return /[\\/]src[\\/]lib[\\/]auth\.ts$/.test(r) ? stubAuth : r;
};
