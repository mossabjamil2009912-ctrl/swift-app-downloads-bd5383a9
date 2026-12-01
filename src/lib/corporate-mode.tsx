import { useEffect, useState } from "react";

const KEY = "actes-corporate-mode";
const EVENT = "actes-corporate-change";

function apply(on: boolean) {
  document.documentElement.classList.toggle("corporate", on);
}

export function useCorporateMode() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = () => {
      try {
        const v = localStorage.getItem(KEY) === "1";
        setOn(v);
        apply(v);
      } catch { /* Keep the current in-memory preference. */ }
    };
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  const toggle = () => {
    const next = !on;
    try { localStorage.setItem(KEY, next ? "1" : "0"); } catch { /* blocked storage */ }
    setOn(next);
    apply(next);
    window.dispatchEvent(new Event(EVENT));
  };
  return [on, toggle] as const;
}
