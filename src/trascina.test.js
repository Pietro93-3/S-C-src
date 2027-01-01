import { describe, it, expect } from "vitest";
import { postoDi, spostaIn } from "./components/useTrascina.js";

describe("tieni premuto e sposta", () => {
  const righe = [{ top: 0, h: 50 }, { top: 50, h: 70 }, { top: 120, h: 50 }];
  it("il posto lo decide il centro della riga", () => {
    expect(postoDi(righe, 0, 25)).toBe(0);
    expect(postoDi(righe, 0, 90)).toBe(1);
    expect(postoDi(righe, 0, 500)).toBe(2);
    expect(postoDi(righe, 2, -80)).toBe(0);
  });
  it("le altre restano in ordine", () => {
    expect(spostaIn(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(spostaIn(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
  });
});
