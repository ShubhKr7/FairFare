// @vitest-environment node
// Unit tests for devToolsBlocker utility functions
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// Capture the runner's default import.meta.env values so individual tests can
// flip DEV/MODE without leaking state into the next test.
const envDefaults = { DEV: import.meta.env.DEV, MODE: import.meta.env.MODE };

describe("devToolsBlocker - class structure", () => {
  let DevToolsBlocker;
  let mockGetElementById;
  let mockCreateElement;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Create mock functions that can track calls
    mockGetElementById = vi.fn().mockReturnValue(null);
    mockCreateElement = vi.fn().mockImplementation((tag) => ({
      id: "",
      style: {},
      innerHTML: "",
      appendChild: vi.fn(),
      remove: vi.fn(),
      setAttribute: vi.fn(),
    }));

    // Mock browser globals with dev mode disabled (not localhost)
    global.window = {
      location: { hostname: "example.com", port: "80" },
      addEventListener: vi.fn(),
    };
    global.document = {
      addEventListener: vi.fn(),
      getElementById: mockGetElementById,
      createElement: mockCreateElement,
      body: { appendChild: vi.fn() },
      head: { appendChild: vi.fn() },
    };
    global.confirm = vi.fn(() => false);
    global.alert = vi.fn();
    global.setInterval = vi.fn(() => 123);
    global.clearInterval = vi.fn();
    // Mock setTimeout to track calls without executing callbacks (prevents infinite recursion)
    global.setTimeout = vi.fn(() => 456);
    global.performance = { now: vi.fn(() => 100) };

    // Mock import.meta.env for development mode detection
    vi.stubGlobal('import', {
      meta: {
        env: {
          DEV: false,
          MODE: 'production',
        }
      }
    });

    // Import fresh module instance
    const module = await import("../../../src/utils/devToolsBlocker");
    DevToolsBlocker = module.default;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    Object.assign(import.meta.env, envDefaults);
  });

  describe("class structure", () => {
    it("has all required methods", async () => {
      expect(DevToolsBlocker.blockKeyboardShortcuts).toBeDefined();
      expect(DevToolsBlocker.blockRightClick).toBeDefined();
      expect(DevToolsBlocker.detectDevTools).toBeDefined();
      expect(DevToolsBlocker.blockDebugger).toBeDefined();
      expect(DevToolsBlocker.onDevToolsOpen).toBeDefined();
      expect(DevToolsBlocker.showWarning).toBeDefined();
      expect(DevToolsBlocker.showBlockOverlay).toBeDefined();
      expect(DevToolsBlocker.destroy).toBeDefined();
    });

    it("is a singleton instance with state properties", async () => {
      expect(DevToolsBlocker.detectionCount).toBeDefined();
      expect(DevToolsBlocker.hasShownOverlay).toBeDefined();
      expect(DevToolsBlocker.checkInterval).toBeDefined();
    });
  });

  describe("blockKeyboardShortcuts", () => {
    it("registers keydown event listener", async () => {
      DevToolsBlocker.blockKeyboardShortcuts();

      expect(document.addEventListener).toHaveBeenCalledWith('keydown', expect.any(Function), true);
    });

    it("prevents F12 key", async () => {
      DevToolsBlocker.blockKeyboardShortcuts();

      const listener = document.addEventListener.mock.calls[0][1];
      const event = { keyCode: 123, key: "F12", preventDefault: vi.fn(), stopPropagation: vi.fn() };
      listener(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(event.stopPropagation).toHaveBeenCalled();
    });

    it("prevents Ctrl+Shift+I", async () => {
      DevToolsBlocker.blockKeyboardShortcuts();

      const listener = document.addEventListener.mock.calls[0][1];
      const event = { keyCode: 73, key: "I", ctrlKey: true, shiftKey: true, preventDefault: vi.fn(), stopPropagation: vi.fn() };
      listener(event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    it("prevents Ctrl+U", async () => {
      DevToolsBlocker.blockKeyboardShortcuts();

      const listener = document.addEventListener.mock.calls[0][1];
      const event = { keyCode: 85, key: "u", ctrlKey: true, shiftKey: false, preventDefault: vi.fn(), stopPropagation: vi.fn() };
      listener(event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    it("prevents Ctrl+Shift+J (console)", async () => {
      DevToolsBlocker.blockKeyboardShortcuts();

      const listener = document.addEventListener.mock.calls[0][1];
      const event = { keyCode: 74, key: "J", ctrlKey: true, shiftKey: true, preventDefault: vi.fn(), stopPropagation: vi.fn() };
      listener(event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    it("prevents Ctrl+Shift+C (inspect element)", async () => {
      DevToolsBlocker.blockKeyboardShortcuts();

      const listener = document.addEventListener.mock.calls[0][1];
      const event = { keyCode: 67, key: "C", ctrlKey: true, shiftKey: true, preventDefault: vi.fn(), stopPropagation: vi.fn() };
      listener(event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    it("prevents Ctrl+Shift+K (Firefox console)", async () => {
      DevToolsBlocker.blockKeyboardShortcuts();

      const listener = document.addEventListener.mock.calls[0][1];
      const event = { keyCode: 75, key: "K", ctrlKey: true, shiftKey: true, preventDefault: vi.fn(), stopPropagation: vi.fn() };
      listener(event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    it("falls through on unrelated keys", async () => {
      DevToolsBlocker.blockKeyboardShortcuts();

      const listener = document.addEventListener.mock.calls[0][1];
      const event = { keyCode: 65, key: "a", ctrlKey: false, shiftKey: false, preventDefault: vi.fn(), stopPropagation: vi.fn() };
      listener(event);

      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    it("detects shortcuts by key name when keyCode is unavailable", async () => {
      DevToolsBlocker.blockKeyboardShortcuts();

      const listener = document.addEventListener.mock.calls[0][1];
      // Each event has a neutral keyCode so the key-name operand is what matches
      const events = [
        { keyCode: 0, key: "F12", ctrlKey: false, shiftKey: false, preventDefault: vi.fn(), stopPropagation: vi.fn() },
        { keyCode: 0, key: "I", ctrlKey: true, shiftKey: true, preventDefault: vi.fn(), stopPropagation: vi.fn() },
        { keyCode: 0, key: "J", ctrlKey: true, shiftKey: true, preventDefault: vi.fn(), stopPropagation: vi.fn() },
        { keyCode: 0, key: "C", ctrlKey: true, shiftKey: true, preventDefault: vi.fn(), stopPropagation: vi.fn() },
        { keyCode: 0, key: "u", ctrlKey: true, shiftKey: false, preventDefault: vi.fn(), stopPropagation: vi.fn() },
        { keyCode: 0, key: "K", ctrlKey: true, shiftKey: true, preventDefault: vi.fn(), stopPropagation: vi.fn() },
      ];

      for (const event of events) {
        listener(event);
        expect(event.preventDefault).toHaveBeenCalled();
      }
    });
  });

  describe("blockRightClick", () => {
    it("registers contextmenu event listener", async () => {
      DevToolsBlocker.blockRightClick();

      expect(document.addEventListener).toHaveBeenCalledWith('contextmenu', expect.any(Function), true);
    });

    it("blocks context menu events and shows a warning", async () => {
      DevToolsBlocker.blockRightClick();

      const listener = document.addEventListener.mock.calls.find((c) => c[0] === 'contextmenu')[1];
      const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
      const result = listener(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(result).toBe(false);
    });
  });

  describe("init", () => {
    it("disables the blocker in development mode", async () => {
      // Vitest runs with DEV=true by default
      const logSpy = vi.spyOn(console, 'log');

      DevToolsBlocker.init();

      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('disabled in development'));
      logSpy.mockRestore();
    });

    it("activates all blocking mechanisms in production mode", async () => {
      import.meta.env.DEV = false;
      import.meta.env.MODE = 'production';

      const spied = ['blockKeyboardShortcuts', 'blockRightClick', 'detectDevTools', 'blockDebugger'].map(
        (m) => vi.spyOn(DevToolsBlocker, m)
      );

      DevToolsBlocker.init();

      spied.forEach((spy) => expect(spy).toHaveBeenCalled());
      spied.forEach((spy) => spy.mockRestore());
    });
  });

  describe("detectDevTools", () => {
    it("registers resize event listener", async () => {
      DevToolsBlocker.detectDevTools();

      expect(window.addEventListener).toHaveBeenCalledWith('resize', expect.any(Function));
    });

    it("sets up interval for periodic checking", async () => {
      DevToolsBlocker.detectDevTools();

      expect(setInterval).toHaveBeenCalledWith(expect.any(Function), 1000);
      expect(DevToolsBlocker.checkInterval).toBe(123);
    });

    it("tracks dev tools open and close transitions on resize", async () => {
      Object.assign(global.window, {
        outerWidth: 1024,
        innerWidth: 1024,
        outerHeight: 768,
        innerHeight: 768,
      });

      DevToolsBlocker.detectDevTools(); // initial check: no gap -> close branch, state stays closed
      expect(DevToolsBlocker.isDevToolsOpen).toBe(false);

      const resize = window.addEventListener.mock.calls.find((c) => c[0] === "resize")[1];

      // Width gap alone exceeds the threshold -> detected open
      global.window.outerWidth = 2000;
      resize();
      expect(DevToolsBlocker.isDevToolsOpen).toBe(true);

      // Still open -> inner open-skip branch (count is not re-incremented)
      resize();
      expect(DevToolsBlocker.detectionCount).toBe(1);

      // Restore the width, heights equal -> close branch resets state
      global.window.outerWidth = 1024;
      resize();
      expect(DevToolsBlocker.isDevToolsOpen).toBe(false);
      expect(DevToolsBlocker.detectionCount).toBe(0);

      // Height gap alone also triggers detection -> open again
      global.window.outerHeight = 3000;
      resize();
      expect(DevToolsBlocker.isDevToolsOpen).toBe(true);

      // Back to normal size -> close
      global.window.outerHeight = 768;
      resize();
      expect(DevToolsBlocker.isDevToolsOpen).toBe(false);

      // Already closed -> close-skip branch
      resize();
      expect(DevToolsBlocker.detectionCount).toBe(0);
    });
  });

  describe("blockDebugger", () => {
    it("sets up debugger loop with setTimeout", async () => {
      DevToolsBlocker.blockDebugger();

      // Our mock setTimeout only captures the initial call, not the recursive one
      expect(setTimeout).toHaveBeenCalledTimes(1);
    });

    it("runs one debugger loop iteration and reschedules", async () => {
      DevToolsBlocker.detectionCount = 0;
      DevToolsBlocker.blockDebugger();

      const loop = setTimeout.mock.calls[0][0];
      loop(); // start/end both 100 -> no timing gap detected

      expect(setTimeout).toHaveBeenCalledTimes(2); // recursive reschedule captured
    });

    it("treats a timing gap as dev tools being open", async () => {
      DevToolsBlocker.detectionCount = 0;
      global.performance.now.mockReturnValueOnce(100).mockReturnValueOnce(500);
      DevToolsBlocker.blockDebugger();

      const loop = setTimeout.mock.calls[0][0];
      loop(); // 500 - 100 > 100 -> onDevToolsOpen()

      expect(DevToolsBlocker.detectionCount).toBe(1);
    });

    it("swallows errors from the debugger loop", async () => {
      global.performance.now.mockImplementation(() => {
        throw new Error('timing unavailable');
      });
      DevToolsBlocker.blockDebugger();

      const loop = setTimeout.mock.calls[0][0];
      expect(() => loop()).not.toThrow();
      expect(setTimeout).toHaveBeenCalledTimes(2); // still reschedules
    });
  });

  describe("onDevToolsOpen", () => {
    it("debounces detections and shows overlay after 3 attempts", async () => {
      DevToolsBlocker.detectionCount = 0;
      DevToolsBlocker.hasShownOverlay = false;

      // First detection
      DevToolsBlocker.onDevToolsOpen();
      expect(DevToolsBlocker.detectionCount).toBe(1);
      expect(DevToolsBlocker.hasShownOverlay).toBe(false);

      // Second detection
      DevToolsBlocker.onDevToolsOpen();
      expect(DevToolsBlocker.detectionCount).toBe(2);
      expect(DevToolsBlocker.hasShownOverlay).toBe(false);

      // Third detection should show overlay
      DevToolsBlocker.onDevToolsOpen();
      expect(DevToolsBlocker.detectionCount).toBe(3);
      expect(DevToolsBlocker.hasShownOverlay).toBe(true);
    });

    it("only shows overlay once", async () => {
      DevToolsBlocker.hasShownOverlay = true;
      DevToolsBlocker.detectionCount = 5;

      DevToolsBlocker.onDevToolsOpen();
      expect(DevToolsBlocker.detectionCount).toBe(6); // Should still increment
      expect(DevToolsBlocker.hasShownOverlay).toBe(true); // Should remain true
    });
  });

  describe("showWarning", () => {
    it("creates notification element with correct id", async () => {
      DevToolsBlocker.showWarning();

      expect(mockGetElementById).toHaveBeenCalledWith("dev-tools-warning-toast");
      expect(mockCreateElement).toHaveBeenCalledWith("div");
      expect(document.body.appendChild).toHaveBeenCalled();
    });

    it("reuses existing notification and triggers re-animation", async () => {
      // First call creates the notification - getElementById is called twice in showWarning
      DevToolsBlocker.showWarning();
      expect(mockGetElementById).toHaveBeenCalledTimes(2);

      // Mock getElementById to return an existing element
      mockGetElementById.mockReturnValue({
        style: {},
        setAttribute: vi.fn(),
      });

      // Second call should reuse existing element - getElementById is called again
      DevToolsBlocker.showWarning();
      expect(mockGetElementById).toHaveBeenCalledTimes(3); // 1 more call
    });

    it("re-animates an existing notification after the re-trigger delay", () => {
      const existing = { style: {} };
      mockGetElementById.mockReturnValue(existing);

      DevToolsBlocker.showWarning();
      expect(existing.style.animation).toBe("none");

      // The 10ms re-animation timer is captured but not auto-executed
      setTimeout.mock.calls[0][0]();
      expect(existing.style.animation).toBe("slideInRight 0.4s ease-out");
    });

    it("auto-removes a created notification after the slide-out delay", () => {
      DevToolsBlocker.showWarning();
      const notification = mockCreateElement.mock.results[0].value;
      notification.parentNode = {};

      // Flush the 3000ms auto-remove timer
      setTimeout.mock.calls[0][0]();
      expect(notification.style.animation).toBe("slideOutRight 0.4s ease-out");

      // Flush the nested 400ms removal timer
      setTimeout.mock.calls[1][0]();
      expect(notification.remove).toHaveBeenCalled();
    });

    it("skips removal when the notification was already detached", () => {
      DevToolsBlocker.showWarning();
      const notification = mockCreateElement.mock.results[0].value;
      // parentNode stays undefined
      setTimeout.mock.calls[0][0]();
      setTimeout.mock.calls[1][0]();

      expect(notification.remove).not.toHaveBeenCalled();
    });

    it("does not append style element when it already exists in document head", () => {
      // First create the notification so that the style element check works
      mockGetElementById.mockReturnValueOnce(null).mockReturnValueOnce({ id: "dev-tools-warning-styles" });

      // Mock createElement to return proper notification object
      const mockNotification = {
        id: "",
        style: {},
        innerHTML: "",
        appendChild: vi.fn(),
        remove: vi.fn(),
        parentNode: {},
        setAttribute: vi.fn(),
      };
      mockCreateElement.mockReturnValueOnce(mockNotification);

      DevToolsBlocker.showWarning();

      // The style element should NOT be appended since it already exists
      expect(document.head.appendChild).not.toHaveBeenCalled();
    });

    it("appends style element when it does not exist in document head", () => {
      // No existing style element - return null for style check
      const mockStyle = {
        id: "",
        textContent: "",
        appendChild: vi.fn(),
      };
      mockGetElementById
        .mockReturnValueOnce(null) // for notification check (existingNotification)
        .mockReturnValueOnce(null); // for style check (dev-tools-warning-styles)

      mockCreateElement
        .mockReturnValueOnce({
          id: "",
          style: {},
          innerHTML: "",
          appendChild: vi.fn(),
          remove: vi.fn(),
          parentNode: {},
          setAttribute: vi.fn(),
        })
        .mockReturnValueOnce(mockStyle);

      DevToolsBlocker.showWarning();

      // Style should be appended and given id
      expect(mockStyle.id).toBe("dev-tools-warning-styles");
      expect(document.head.appendChild).toHaveBeenCalledWith(mockStyle);
    });
  });

  describe("showBlockOverlay", () => {
    it("creates overlay element with correct id", async () => {
      DevToolsBlocker.showBlockOverlay();

      expect(mockGetElementById).toHaveBeenCalledWith("dev-tools-block-overlay");
      expect(mockCreateElement).toHaveBeenCalledWith("div");
      expect(document.body.appendChild).toHaveBeenCalled();
    });

    it("does not create duplicate overlay", async () => {
      // First call creates overlay
      DevToolsBlocker.showBlockOverlay();

      // Mock getElementById to return existing overlay
      mockGetElementById.mockReturnValue({});

      // Second call should not create another
      DevToolsBlocker.showBlockOverlay();

      // Should check for existing overlay both times
      expect(mockGetElementById).toHaveBeenNthCalledWith(1, "dev-tools-block-overlay");
      expect(mockGetElementById).toHaveBeenNthCalledWith(2, "dev-tools-block-overlay");
    });
  });

  describe("destroy", () => {
    it("clears the check interval", async () => {
      DevToolsBlocker.checkInterval = 456;
      DevToolsBlocker.destroy();

      expect(clearInterval).toHaveBeenCalledWith(456);
    });

    it("does not call clearInterval when checkInterval is null", async () => {
      DevToolsBlocker.checkInterval = null;
      DevToolsBlocker.destroy();

      expect(clearInterval).not.toHaveBeenCalled();
    });

    it("does not call clearInterval when checkInterval is 0", async () => {
      DevToolsBlocker.checkInterval = 0;
      DevToolsBlocker.destroy();

      expect(clearInterval).not.toHaveBeenCalled();
    });
  });
});