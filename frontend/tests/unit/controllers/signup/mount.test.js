// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/signup/mount.test.js
// -----------------------------------------------------------------------------
// Unit tests for the sign-up mount controller: the scroll-to-top on mount
// and the legal-documents fetch (success, partial data, failure).
// =============================================================================

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import { act, renderHook } from "@testing-library/react";

const { axiosGetMock, toastErrorMock } = vi.hoisted(() => ({
  axiosGetMock: vi.fn(),
  toastErrorMock: vi.fn(),
}));

vi.mock("axios", () => ({
  default: { get: (...args) => axiosGetMock(...args), post: vi.fn() },
}));

vi.mock("react-hot-toast", () => {
  const toast = Object.assign(vi.fn(), {
    error: (...args) => toastErrorMock(...args),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  });
  return { default: toast, toast };
});

import { useSignupMount } from "../../../../src/controllers/signup/mount";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

describe("useSignupMount", () => {
  const handleScrollTop = vi.fn();
  const setTermsContent = vi.fn();
  const setPrivacyContent = vi.fn();
  const setLoadingDocs = vi.fn();
  let consoleSpy;

  beforeEach(() => {
    axiosGetMock.mockReset();
    setTermsContent.mockReset();
    setPrivacyContent.mockReset();
    setLoadingDocs.mockReset();
    consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it("returns an empty object", () => {
    const { result } = renderHook(() =>
      useSignupMount(handleScrollTop, setTermsContent, setPrivacyContent, setLoadingDocs)
    );

    expect(result.current).toEqual({});
  });

  it("scrolls to the top on mount", () => {
    renderHook(() =>
      useSignupMount(handleScrollTop, setTermsContent, setPrivacyContent, setLoadingDocs)
    );

    expect(handleScrollTop).toHaveBeenCalledTimes(1);
  });

  it("fetches the active terms and privacy documents in parallel", async () => {
    axiosGetMock.mockResolvedValue({ data: {} });

    await act(async () => {
      renderHook(() =>
        useSignupMount(
          vi.fn(),
          vi.fn(),
          vi.fn(),
          vi.fn()
        )
      );
    });

    expect(axiosGetMock).toHaveBeenCalledTimes(2);
    expect(axiosGetMock).toHaveBeenNthCalledWith(
      1,
      `${API_BASE}/terms/active?type=terms`
    );
    expect(axiosGetMock).toHaveBeenNthCalledWith(
      2,
      `${API_BASE}/terms/active?type=privacy`
    );
  });

  it("stores the fetched documents and switches the loader off", async () => {
    const terms = { version: "1.0", term: "terms-body" };
    const privacy = { version: "2.0", term: "privacy-body" };
    axiosGetMock
      .mockResolvedValueOnce({ data: terms })
      .mockResolvedValueOnce({ data: privacy });

    await act(async () => {
      renderHook(() =>
        useSignupMount(
          vi.fn(),
          setTermsContent,
          setPrivacyContent,
          setLoadingDocs
        )
      );
    });

    expect(setTermsContent).toHaveBeenCalledWith(terms.term);
    expect(setPrivacyContent).toHaveBeenCalledWith(privacy.term);
    expect(setLoadingDocs).toHaveBeenCalledWith(false);
  });

  it("skips storing a document when the server omits its term payload", async () => {
    axiosGetMock
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: {} });

    await act(async () => {
      renderHook(() =>
        useSignupMount(
          vi.fn(),
          setTermsContent,
          setPrivacyContent,
          setLoadingDocs
        )
      );
    });

    expect(setTermsContent).not.toHaveBeenCalled();
    expect(setPrivacyContent).not.toHaveBeenCalled();
    expect(setLoadingDocs).toHaveBeenCalledWith(false);
  });

  it("reports a fetch failure through a toast and still switches the loader off", async () => {
    axiosGetMock.mockRejectedValue(new Error("network down"));

    await act(async () => {
      renderHook(() =>
        useSignupMount(
          vi.fn(),
          setTermsContent,
          setPrivacyContent,
          setLoadingDocs
        )
      );
    });

    expect(setTermsContent).not.toHaveBeenCalled();
    expect(setPrivacyContent).not.toHaveBeenCalled();
    expect(toastErrorMock).toHaveBeenCalledWith(
      "Failed to load legal documents"
    );
    expect(consoleSpy).toHaveBeenCalled();
    expect(setLoadingDocs).toHaveBeenCalledWith(false);
  });
});
