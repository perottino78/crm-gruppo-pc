import { test } from "node:test";
import assert from "node:assert/strict";
import { dividiSerramentiPerMateriale } from "../../src/lib/listini/tassonomia";

const t = (value: string) => ({ value, label: value }) as never;

test("un materiale con famiglie e voci dirette resta un solo gruppo (niente nomi doppi)", () => {
  const gruppi = [{
    nome: "SERRAMENTI",
    tipologie: [],
    sottogruppi: [
      { nome: "Legno", tipologie: [t("SERRAMENTI_LEGNO_PLACEHOLDER")] },
      { nome: "Legno — Coprifili", tipologie: [t("COPRIF_K_L_CL40"), t("COPRIF_K_L_CL60"), t("COPRIF_K_L_CL80")] },
      { nome: "PVC — Coprifili e angolari", tipologie: [t("COPRIF_K_P_PRF0401T")] },
      { nome: "Acciaio", tipologie: [t("ACCIAIO_X")] },
    ],
  }];
  const r = dividiSerramentiPerMateriale(gruppi);
  const nomi = r.map((g) => g.nome);
  assert.equal(new Set(nomi).size, nomi.length, "nomi dei gruppi unici");
  const legno = r.find((g) => g.nome === "SERRAMENTI · Legno")!;
  assert.deepEqual(legno.sottogruppi!.map((s) => s.nome).sort(), ["Coprifili", "Serramenti"]);
  const pvc = r.find((g) => g.nome === "SERRAMENTI · PVC")!;
  assert.deepEqual(pvc.sottogruppi!.map((s) => s.nome), ["Coprifili e angolari"]);
  assert.ok(r.some((g) => g.nome === "SERRAMENTI · Acciaio" && g.tipologie.length === 1));
});
