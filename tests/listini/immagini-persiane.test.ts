import { test } from "node:test";
import assert from "node:assert/strict";
import { nomeImmaginePersiana } from "../../src/lib/listini/immagini-persiane";

test("persiane blindate", () => {
  assert.equal(nomeImmaginePersiana("PERSIANEBLINDATE_STECCA_APERTA_CL3_2ANTE"), "stecca-aperta-2");
  assert.equal(nomeImmaginePersiana("PERSIANEBLINDATE_DOGATA_VERT_CL4_120_200_1ANTA"), "dogata-vert-1");
  assert.equal(nomeImmaginePersiana("PERSIANEBLINDATE_DOGATA_ORIZZ_CL3_OLTRE200_4ANTE"), "dogata-orizz-4");
  assert.equal(nomeImmaginePersiana("PERSIANEBLINDATE_ANTONE_MONOLAMIERA_CL3_3ANTE"), "antone-mono-3");
  assert.equal(nomeImmaginePersiana("PERSIANEBLINDATE_ANTONE_DOPPIALAMIERA_CL4_1ANTA"), "antone-doppia-1");
});
test("persiane orientabili e a doghe verticali", () => {
  assert.equal(nomeImmaginePersiana("PERSIANEGOCCIA_PERSIANA2A"), "orientabile-persiana-2");
  assert.equal(nomeImmaginePersiana("PERSIANEGOCCIA_PORTAPERSIANA4A"), "orientabile-portapersiana-4");
  assert.equal(nomeImmaginePersiana("PERSIANEGOCCIA_DOGHEVERTICALI_PERSIANA3A"), "doghe-vert-persiana-3");
  assert.equal(nomeImmaginePersiana("PERSIANEGOCCIA_DOGHEVERTICALI_PORTAPERSIANA1A"), "doghe-vert-portapersiana-1");
});
test("non persiane", () => {
  assert.equal(nomeImmaginePersiana("OPTIMA_F1A"), null);
});
