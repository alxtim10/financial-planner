import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Bersihkan DOM hasil render setelah setiap test agar state antartest tetap terisolasi.
afterEach(() => {
  cleanup();
});
