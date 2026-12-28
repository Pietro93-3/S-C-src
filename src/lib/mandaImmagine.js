// Manda un canvas come immagine; dove non si può condividere, la scarica.
export async function mandaImmagine(canvas, nome) {
  const blob = await new Promise(ok => canvas.toBlob(ok, "image/png"));
  if (!blob) return "errore";
  const file = new File([blob], `${nome}.png`, { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return "ok"; }
  } catch (e) { if (e?.name === "AbortError") return "ok"; }
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "scaricata";
}
