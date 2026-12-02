import { test } from "node:test";
import assert from "node:assert/strict";
import { eVideo, tipoVideo, prefissoBlob } from "../../src/lib/documenti/video";

test("riconosce i video dal tipo o dall'estensione", () => {
  assert.equal(eVideo("vetrata.mp4", ""), true);
  assert.equal(eVideo("IMG_0001.MOV", ""), true);
  assert.equal(eVideo("clip", "video/quicktime"), true);
  assert.equal(eVideo("foto.jpg", "image/jpeg"), false);
  assert.equal(eVideo("scheda.pdf", "application/pdf"), false);
});

test("tipo del video quando il browser non lo dice", () => {
  assert.equal(tipoVideo("a.MOV", ""), "video/quicktime");
  assert.equal(tipoVideo("a.mp4", ""), "video/mp4");
  assert.equal(tipoVideo("a.bin", "video/webm"), "video/webm");
});

test("cartella dell'archivio per scheda, senza caratteri strani", () => {
  assert.equal(prefissoBlob("COMMESSA", "abc123"), "documenti/commessa/abc123/");
  assert.equal(prefissoBlob("CLIENTE", "../x"), "documenti/cliente/x/");
});
