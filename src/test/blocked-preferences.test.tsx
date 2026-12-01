import { act, cleanup, render, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { currentLang, LanguageRuntime, setLang } from "@/lib/i18n";
import { useCorporateMode } from "@/lib/corporate-mode";

afterEach(() => { cleanup(); vi.restoreAllMocks(); setLang("ar"); });

function blockStorage() {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("Blocked", "SecurityError"); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Blocked", "SecurityError"); });
}

it("keeps language controls working when iframe storage is blocked", () => {
  blockStorage();
  expect(() => render(<LanguageRuntime />)).not.toThrow();
  act(() => setLang("en"));
  expect(currentLang()).toBe("en");
});

it("keeps display preferences in memory when iframe storage is blocked", () => {
  blockStorage();
  const { result } = renderHook(() => useCorporateMode());
  expect(result.current[0]).toBe(false);
  act(() => result.current[1]());
  expect(result.current[0]).toBe(true);
});