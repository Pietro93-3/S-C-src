import { useState, useCallback } from "react";
import { loadLS, saveLS } from "./storage.js";

export function useCustomExercises() {
  const [list, setList] = useState(() => loadLS("pb_custom_exercises", []));

  const add = useCallback((name, group) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setList(prev => {
      if (prev.some(e => e.name.toLowerCase() === trimmed.toLowerCase())) return prev;
      const next = [...prev, { name: trimmed, group }];
      saveLS("pb_custom_exercises", next);
      return next;
    });
  }, []);

  const remove = useCallback((name) => {
    setList(prev => {
      const next = prev.filter(e => e.name !== name);
      saveLS("pb_custom_exercises", next);
      return next;
    });
  }, []);

  return { customExercises: list, addCustomExercise: add, removeCustomExercise: remove };
}
