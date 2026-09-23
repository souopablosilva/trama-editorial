import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

if (typeof window !== "undefined") {
  Object.defineProperty(window.navigator, "language", { configurable: true, value: "pt-BR" });
  Object.defineProperty(window.navigator, "languages", { configurable: true, value: ["pt-BR"] });
}

if (typeof HTMLElement !== "undefined" && typeof Range !== "undefined") {
  const emptyRects = () => [] as unknown as DOMRectList;
  const emptyRect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}) });
  Object.defineProperty(HTMLElement.prototype, "getClientRects", { configurable: true, value: emptyRects });
  Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", { configurable: true, value: emptyRect });
  Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: emptyRects });
  Object.defineProperty(Range.prototype, "getBoundingClientRect", { configurable: true, value: emptyRect });
  if (!document.elementFromPoint) Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => null });
}

afterEach(() => {
  cleanup();
});
