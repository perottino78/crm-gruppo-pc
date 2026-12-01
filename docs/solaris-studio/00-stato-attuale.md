# Solaris Studio oggi

## Dove sta nel codice
- Pagina: `src/app/(studio)/solaris/progetto/[id]/page.tsx` — controlla l'accesso (amministratore e tecnico Solaris vedono
  tutti i progetti, il commerciale solo i suoi, `getSolarisLivello`) e apre lo Studio in un iframe.
- Studio vero e proprio: `public/solaris-studio/studio.html` servito da `GET /api/solaris/studio/[id]`.
- Salvataggio: `POST /api/solaris/progetto/[id]/save`; foto: `/api/solaris/progetto/[id]/foto`.
- Simulatore pubblico per i lead: `/api/solaris/simula/lead` (pagina `/simula`).
- Tabella: `SolarisProgetto` in `prisma/schema.prisma` (una per preventivo, `preventivoId` unico).

## Passi del wizard attuale
1. **Casa e consumi** — nome, indirizzo, coordinate, zona climatica, consumo kWh, prezzo energia, fascia F1, presenza di giorno, quiz abitudini.
2. **Tetto e sole** — orientamento, inclinazione, numero pannelli, batteria (0/5/10/15 kWh), pannello e inverter dal catalogo `SolarisComponente`.
   Nella «Foto del tetto» i pannelli si posano alla misura vera sulla falda (larghezza lungo la grondaia × lunghezza lungo la pendenza,
   margine 30 cm, fughe 2 cm, in verticale o in orizzontale): il numero resta quello scelto o calcolato sui consumi, limitato ai posti
   che ci stanno; un tocco sulla foto aggiunge o toglie il singolo pannello, «Riempi la falda» e «Rimetti in ordine» per ripartire.
3. **Risparmio** — produzione stimata, risparmio anno 1 e 25 anni, rientro, autonomia.
4. **Proposta** — riepilogo e «← Torna al preventivo»: nel CRM il banner verde importa le righe nell'offerta.

Costi (€/kWp, €/kWh batteria, detrazione) visibili solo all'amministratore.

## Limite
Pensato per il **residenziale monofase**: nessuna distinzione monofase/trifase, nessun avviso per SPI esterno,
nessuna checklist per gli impianti ≥ 20 kWp.

## Due versioni (dicembre 2026)
- **iPad** (`studio.html`): la consulenza da mostrare al cliente, come sopra.
- **Computer** (`studio-desktop.html`): progettazione con più falde e ostacoli sulla cartina satellitare, simulazione a 25 anni con tabella,
  riepilogo e «← Porta nel preventivo». Si apre da sola sul computer; i pulsanti «📱 Vista iPad» / «🖥️ Computer» passano dall'una all'altra.
- Stesso progetto e stessi calcoli (`public/solaris-studio/motore.js`): il cliente vede gli stessi numeri nelle due versioni.
