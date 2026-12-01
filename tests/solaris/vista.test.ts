import { test } from "node:test";
import assert from "node:assert/strict";
import { vistaStudio, fileStudio, paginaSceltaVista } from "../../src/lib/solaris/vista";

test("vista dello Studio: solo desktop o ipad", () => {
  assert.equal(vistaStudio("desktop"), "desktop");
  assert.equal(vistaStudio("ipad"), "ipad");
  assert.equal(vistaStudio(null), null);
  assert.equal(vistaStudio(""), null);
  assert.equal(vistaStudio("altro"), null);
});

test("vista dello Studio: file giusto", () => {
  assert.equal(fileStudio("desktop"), "studio-desktop.html");
  assert.equal(fileStudio("ipad"), "studio.html");
});

test("pagina di scelta: rimanda con ?vista= e ricorda la scelta del dispositivo", () => {
  const h = paginaSceltaVista();
  assert.ok(h.includes('searchParams.set("vista",v)'));
  assert.ok(h.includes("solaris-vista"));
  assert.ok(h.includes("pointer:coarse"));
});

test("le due pagine leggono i dati del progetto dopo </head> (il server inietta window.SOLARIS_INIT lì)", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  for (const f of ["studio.html", "studio-desktop.html"]) {
    const h = fs.readFileSync(path.join(process.cwd(), "public/solaris-studio", f), "utf-8");
    const lettura = h.indexOf("const _INIT=window.SOLARIS_INIT");
    assert.ok(lettura > h.indexOf("</head>"), `${f}: _INIT letto prima dei dati del server`);
    assert.ok(h.indexOf('src="/solaris-studio/motore.js') > lettura, `${f}: motore.js caricato prima di _INIT`);
  }
});
