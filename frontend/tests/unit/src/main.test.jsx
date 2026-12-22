// =============================================================================
// frontend/tests/unit/main.test.jsx
// -----------------------------------------------------------------------------
// UNIT tests for frontend/src/main.jsx — the app entry point. It has no
// exports, only side effects (devToolsBlocker.init, QueryClient creation,
// React root mount, service-worker registration), so each test re-imports
// the module with vi.resetModules() and asserts on the mocked side effects.
// =============================================================================

// @vitest-environment jsdom

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import React, { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";

const { mockInit, mockRender, mockCreateRoot, mockRouter } = vi.hoisted(() => {
  const mockInit = vi.fn();
  const mockRender = vi.fn();
  const mockCreateRoot = vi.fn(() => ({ render: mockRender }));
  const mockRouter = { __mockRouter: true };
  return { mockInit, mockRender, mockCreateRoot, mockRouter };
});

vi.mock("react-dom/client", () => ({
  createRoot: (node) => mockCreateRoot(node),
}));

vi.mock("firebase/app", () => ({
  initializeApp: vi.fn(() => ({ name: "[DEFAULT]" })),
}));

vi.mock("firebase/messaging", () => ({
  getMessaging: vi.fn(() => ({})),
}));

vi.mock("firebase/auth", () => ({
  getAuth: vi.fn(() => ({})),
  GoogleAuthProvider: vi.fn(),
}));

vi.mock("../../../src/App.jsx", () => ({ default: mockRouter }));

vi.mock("../../../src/utils/devToolsBlocker", () => ({
  default: { init: mockInit },
}));

vi.mock("../../../src/components/AppLockGate", () => ({
  default: ({ children }) =>
    React.createElement("div", { "data-testid": "app-lock-gate" }, children),
}));

// ── Restore navigator.onLine after each test (jsdom re-init) ───────────────
const originalOnLineDescriptor = Object.getOwnPropertyDescriptor(
  Object.getPrototypeOf(navigator),
  "onLine"
);

function setOnline(online) {
  Object.defineProperty(navigator, "onLine", {
    value: online,
    configurable: true,
    writable: true,
  });
}

const importMain = () => import("../../../src/main.jsx");

describe("main entry point", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // main.jsx has no exports: re-run its module-level side effects per test.
    vi.resetModules();
    document.body.innerHTML = '<div id="root"></div>';
    delete navigator.serviceWorker;
    setOnline(true);
  });

  afterEach(() => {
    delete navigator.serviceWorker;
    delete navigator.serviceWorkerController;
    delete window.gtag;
    document.body.innerHTML = "";
    Object.defineProperty(navigator, "onLine", originalOnLineDescriptor);
  });

  it("initializes the dev tools blocker and mounts the app tree", async () => {
    await importMain();

    expect(mockInit).toHaveBeenCalledTimes(1);

    // The React root is created on the #root element from index.html…
    const rootEl = document.getElementById("root");
    expect(mockCreateRoot).toHaveBeenCalledWith(rootEl);

    // …and the tree is StrictMode > QueryClientProvider > AppLockGate >
    // RouterProvider, rendered with a QueryClient.
    expect(mockRender).toHaveBeenCalledTimes(1);
    const [tree] = mockRender.mock.calls[0];
    expect(tree.type).toBe(StrictMode);

    const [providerEl] = tree.props.children && [tree.props.children];
    expect(providerEl.type).toBe(QueryClientProvider);
    expect(providerEl.props.client).toBeInstanceOf(QueryClient);

    const [gateEl] = [providerEl.props.children];
    expect(gateEl.type).toBeDefined();

    const [routerEl] = [gateEl.props.children];
    expect(routerEl.type).toBe(RouterProvider);
    expect(routerEl.props.router).toBe(mockRouter);
  });

  it("registers the service worker and updates it when available", async () => {
    const mockUpdate = vi.fn();
    const mockRegister = vi.fn(() =>
      Promise.resolve({ scope: "/sw-scope/", update: mockUpdate })
    );
    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: mockRegister },
      configurable: true,
    });
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => { });

    await importMain();

    expect(mockRegister).toHaveBeenCalledWith("/firebase-messaging-sw.js", {
      updateViaCache: "none",
    });
    await vi.waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
    expect(logSpy).toHaveBeenCalledWith(
      "Service Worker registered with scope:",
      "/sw-scope/"
    );

    logSpy.mockRestore();
  });

  it("logs when service worker registration fails", async () => {
    const mockRegister = vi.fn(() =>
      Promise.reject(new Error("sw blocked"))
    );
    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: mockRegister },
      configurable: true,
    });
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => { });

    await importMain();

    expect(mockRegister).toHaveBeenCalledWith("/firebase-messaging-sw.js", {
      updateViaCache: "none",
    });
    await vi.waitFor(() =>
      expect(errorSpy).toHaveBeenCalledWith(
        "Service Worker registration failed:",
        expect.any(Error)
      )
    );

    errorSpy.mockRestore();
  });

  it("does nothing when the serviceWorker API is unavailable", async () => {
    await importMain();

    // No navigator.serviceWorker → no registration attempt, but the rest of
    // the bootstrap still runs.
    expect(mockInit).toHaveBeenCalledTimes(1);
    expect(mockRender).toHaveBeenCalledTimes(1);
  });
});
