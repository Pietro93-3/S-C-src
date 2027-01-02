// "Indietro" del telefono chiude questo foglio, e solo questo. `aperto` serve a chi resta
// montato anche da chiuso. Il layout effect registra prima chi sta fuori solo se si apre
// prima: un foglio dentro un altro si apre sempre dopo, con un tocco.
import { useLayoutEffect, useRef } from "react";
import { apriSopra } from "../lib/pilaIndietro.js";

export function useIndietro(chiudi, aperto = true) {
  const ora = useRef(chiudi);
  useLayoutEffect(() => { ora.current = chiudi; });
  useLayoutEffect(() => (aperto ? apriSopra(() => ora.current?.()) : undefined), [aperto]);
}
