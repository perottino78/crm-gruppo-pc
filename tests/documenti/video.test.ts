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

test("HEVC: misure ridotte al Full HD, pari e con le stesse proporzioni", async () => {
  const { misuraHevc } = await import("../../src/lib/documenti/video");
  assert.deepEqual(misuraHevc(3840, 2160), { larghezza: 1920, altezza: 1080 });
  assert.deepEqual(misuraHevc(2160, 3840), { larghezza: 1080, altezza: 1920 }); // verticale del telefono
  assert.deepEqual(misuraHevc(1280, 720), { larghezza: 1280, altezza: 720 }); // già piccolo: non si ingrandisce
  assert.deepEqual(misuraHevc(1921, 1081), { larghezza: 1920, altezza: 1080 });
  const m = misuraHevc(1279, 719);
  assert.equal(m.larghezza % 2, 0); assert.equal(m.altezza % 2, 0);
});

test("HEVC: si converte tutto tranne l'HEVC già in Full HD o meno", async () => {
  const { daConvertire } = await import("../../src/lib/documenti/video");
  assert.equal(daConvertire("avc", 1920, 1080), true);
  assert.equal(daConvertire("hevc", 3840, 2160), true); // 4K dell'iPhone: si riduce
  assert.equal(daConvertire("hevc", 1080, 1920), false);
  assert.equal(daConvertire(null, 640, 480), true);
});

test("HEVC: si tiene il convertito solo se pesa davvero meno, con il nome in .mp4", async () => {
  const { convieneConvertito, nomeHevc } = await import("../../src/lib/documenti/video");
  assert.equal(convieneConvertito(100, 50), true);
  assert.equal(convieneConvertito(100, 96), false);
  assert.equal(convieneConvertito(100, 0), false);
  assert.equal(nomeHevc("IMG_0001.MOV"), "IMG_0001.mp4");
  assert.equal(nomeHevc("vetrata.prova.mp4"), "vetrata.prova.mp4");
  assert.equal(nomeHevc(".mov"), "video.mp4");
});
