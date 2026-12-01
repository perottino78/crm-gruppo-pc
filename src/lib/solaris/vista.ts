// Solaris Studio in due versioni sullo stesso progetto (stessi dati in SolarisProgetto.statoJson, stessi calcoli in public/solaris-studio/motore.js):
// «ipad» = consulenza da mostrare al cliente (studio.html), «desktop» = progettazione al computer con più falde (studio-desktop.html).

export type VistaStudio = "desktop" | "ipad";

/** Vista chiesta nell'indirizzo (?vista=), null se manca o non è valida. */
export function vistaStudio(v: string | null | undefined): VistaStudio | null {
  return v === "desktop" || v === "ipad" ? v : null;
}

/** File HTML dello Studio per la vista. */
export function fileStudio(v: VistaStudio): string {
  return v === "desktop" ? "studio-desktop.html" : "studio.html";
}

/** Pagina minima che sceglie la vista: quella usata l'ultima volta su questo dispositivo (localStorage «solaris-vista»),
 *  altrimenti schermo touch o stretto (iPad, telefono) → iPad, computer con il mouse → desktop. */
export function paginaSceltaVista(): string {
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Solaris Studio</title><script>
(function(){var v=null;try{v=localStorage.getItem("solaris-vista");}catch(e){}
if(v!=="ipad"&&v!=="desktop"){var touch=window.matchMedia&&window.matchMedia("(pointer:coarse)").matches;v=touch||window.innerWidth<1100?"ipad":"desktop";}
var u=new URL(location.href);u.searchParams.set("vista",v);location.replace(u.toString());})();
</script></head><body style="font-family:sans-serif;color:#5B6B82;padding:40px">Apro Solaris Studio…</body></html>`;
}
