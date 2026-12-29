// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/features/upi-screenshot-expense/UpiScreenshotExpensePopup.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the UpiScreenshotExpensePopup feature component.
// Flow covered: screenshot pick (camera/gallery/shared file) -> AI parse of
// amount/title -> review/edit -> personal | group | friend submit handoffs,
// plus validation, close/reset and lazy-loaded pickers.
// =============================================================================

import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act, cleanup } from "@testing-library/react";
import UpiScreenshotExpensePopup from "../../../../src/features/upi-screenshot-expense/UpiScreenshotExpensePopup";

// ---------------------------------------------------------------------------
// Hoisted mocks — referenced inside vi.mock factories below
// ---------------------------------------------------------------------------
const { mockApi, mockNavigate, mockToast, cookiesGet } = vi.hoisted(() => ({
  mockApi: { get: vi.fn(), post: vi.fn() },
  mockNavigate: vi.fn(),
  mockToast: { success: vi.fn(), error: vi.fn() },
  cookiesGet: vi.fn((key) => (key === "id" ? "test-user-id" : undefined)),
}));

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
// Icons the popup imports; testids make loading/selection states assertable
vi.mock("lucide-react", () => ({
  Camera: (props) => <svg data-testid="camera-icon" {...props} />,
  CheckCircle: (props) => <svg data-testid="check-circle-icon" {...props} />,
  ImagePlus: (props) => <svg data-testid="image-plus-icon" {...props} />,
  Loader2: (props) => <svg data-testid="loader-icon" {...props} />,
  ScanLine: (props) => <svg data-testid="scan-line-icon" {...props} />,
  User: (props) => <svg data-testid="user-icon" {...props} />,
  Users: (props) => <svg data-testid="users-icon" {...props} />,
  Wallet: (props) => <svg data-testid="wallet-icon" {...props} />,
  X: (props) => <svg data-testid="x-icon" {...props} />,
}));

// framer-motion is stubbed globally in tests/setup.js (motion.div renders a div
// and strips animation props, so backdrop/modal clicks work here)

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("../../../../src/utils/api", () => ({
  default: mockApi,
}));

vi.mock("react-hot-toast", () => ({
  default: mockToast,
}));

vi.mock("js-cookie", () => ({
  default: { get: cookiesGet },
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const makeFile = (name = "upi-shot.jpg") =>
  new File(["fake-image-bytes"], name, { type: "image/jpeg" });

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

// Lets jsdom's FileReader load event fire (imageDataUrl for the handoffs)
const flushReader = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });

// The two hidden inputs are always rendered: [0] = camera, [1] = gallery
const getFileInputs = (container) => container.querySelectorAll('input[type="file"]');
const selectGalleryFile = (container, file) =>
  fireEvent.change(getFileInputs(container)[1], { target: { files: [file] } });

describe("UpiScreenshotExpensePopup", () => {
  const makeProps = (overrides = {}) => ({
    isOpen: true,
    onClose: vi.fn(),
    initialFile: null,
    ...overrides,
  });

  let props;

  const renderComponent = (overrides = {}) => {
    props = makeProps(overrides);
    return render(<UpiScreenshotExpensePopup {...props} />);
  };

  beforeAll(() => {
    // The component reads this at render time for the group metadata fetch
    import.meta.env.VITE_API_BASE_URL = "http://api.test";
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.get.mockReset();
    mockApi.post.mockReset();
    localStorage.clear();
    sessionStorage.clear();
    URL.createObjectURL = vi.fn(() => "blob:mock-url");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  // Selects a file and waits for the (successful) AI parse to settle
  const selectFileAndWait = async (container, { amount = null, title = null } = {}) => {
    mockApi.post.mockImplementation((url) => {
      if (url === "/expenses/personal/parse-image") {
        return Promise.resolve({ status: 200, data: { amount, title } });
      }
      return Promise.reject(new Error(`unexpected POST ${url}`));
    });
    selectGalleryFile(container, makeFile());
    await waitFor(() => expect(mockApi.post).toHaveBeenCalled());
  };

  describe("Rendering", () => {
    it("renders nothing when isOpen is false", () => {
      const { container } = renderComponent({ isOpen: false });
      expect(container.innerHTML).toBe("");
    });

    it("renders the header when open", () => {
      renderComponent();
      expect(screen.getByText("Scan UPI Screenshot")).toBeInTheDocument();
      expect(screen.getByText("Snap or pick a payment screenshot")).toBeInTheDocument();
      expect(screen.getByTestId("scan-line-icon")).toBeInTheDocument();
    });

    it("shows the camera and gallery pickers when no screenshot is chosen", () => {
      renderComponent();
      expect(screen.getByText(/Take a photo/)).toBeInTheDocument();
      expect(screen.getByText(/Or pick from gallery/)).toBeInTheDocument();
    });

    it("renders two hidden file inputs — camera with capture, gallery without", () => {
      const { container } = renderComponent();
      const [camera, gallery] = getFileInputs(container);
      expect(camera).toHaveAttribute("type", "file");
      expect(camera).toHaveAttribute("accept", "image/*");
      expect(camera).toHaveAttribute("capture", "environment");
      expect(gallery).toHaveAttribute("type", "file");
      expect(gallery).toHaveAttribute("accept", "image/*");
      expect(gallery).not.toHaveAttribute("capture");
    });
  });

  describe("Screenshot picking", () => {
    it("opens the camera input when 'Take a photo' is clicked", () => {
      const { container } = renderComponent();
      const clickSpy = vi.spyOn(getFileInputs(container)[0], "click");
      fireEvent.click(screen.getByText(/Take a photo/));
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });

    it("opens the gallery input when 'Or pick from gallery' is clicked", () => {
      const { container } = renderComponent();
      const clickSpy = vi.spyOn(getFileInputs(container)[1], "click");
      fireEvent.click(screen.getByText(/Or pick from gallery/));
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });

    it("shows a preview of the selected file", async () => {
      const { container } = renderComponent();
      selectGalleryFile(container, makeFile());

      const img = screen.getByAltText("UPI screenshot");
      expect(img).toHaveAttribute("src", "blob:mock-url");
      expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    });

    it("revokes the previous object URL when the screenshot is replaced", async () => {
      const { container } = renderComponent();
      selectGalleryFile(container, makeFile("first.jpg"));
      expect(screen.getByAltText("UPI screenshot")).toBeInTheDocument();

      selectGalleryFile(container, makeFile("second.jpg"));
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
      expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
      expect(screen.getByAltText("UPI screenshot")).toBeInTheDocument();
    });

    it("opens the gallery input from the 'Change screenshot' button", async () => {
      const { container } = renderComponent();
      selectGalleryFile(container, makeFile());

      const clickSpy = vi.spyOn(getFileInputs(container)[1], "click");
      fireEvent.click(screen.getByRole("button", { name: "Change screenshot" }));
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });

    it("clears the preview when 'Remove screenshot' is clicked", async () => {
      const { container } = renderComponent();
      selectGalleryFile(container, makeFile());
      expect(screen.getByAltText("UPI screenshot")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Remove screenshot" }));
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
      expect(screen.queryByAltText("UPI screenshot")).not.toBeInTheDocument();
      expect(screen.getByText(/Take a photo/)).toBeInTheDocument();
    });

    it("runs the same flow for an externally supplied initialFile", async () => {
      renderComponent({ initialFile: makeFile("shared.jpg") });

      expect(screen.getByAltText("UPI screenshot")).toBeInTheDocument();
      await waitFor(() =>
        expect(mockApi.post).toHaveBeenCalledWith(
          "/expenses/personal/parse-image",
          expect.any(FormData),
          expect.anything()
        )
      );
    });
  });

  describe("AI parsing", () => {
    it("posts the screenshot as multipart FormData with the user id", async () => {
      const { container } = renderComponent();
      const file = makeFile();
      selectGalleryFile(container, file);

      await waitFor(() => expect(mockApi.post).toHaveBeenCalled());

      const [url, formData, config] = mockApi.post.mock.calls[0];
      expect(url).toBe("/expenses/personal/parse-image");
      expect(formData).toBeInstanceOf(FormData);
      expect(formData.get("image")).toBe(file);
      expect(formData.get("userId")).toBe("test-user-id");
      expect(config).toEqual({ headers: { "Content-Type": "multipart/form-data" } });
    });

    it("shows the scanning overlay while parsing is in flight", async () => {
      mockApi.post.mockImplementation(() => new Promise(() => {})); // never settles
      const { container } = renderComponent();
      selectGalleryFile(container, makeFile());

      expect(screen.getByAltText("UPI screenshot")).toBeInTheDocument();
      expect(screen.getByText("Scanning screenshot…")).toBeInTheDocument();
      expect(screen.getByText("AI is reading your screenshot…")).toBeInTheDocument();
      // One spinner on the image overlay, one next to "Review Details"
      expect(screen.getAllByTestId("loader-icon")).toHaveLength(2);
    });

    it("auto-fills amount and title when parsing succeeds", async () => {
      const { container } = renderComponent();
      await selectFileAndWait(container, { amount: "150.5", title: "Chai" });

      await waitFor(() => expect(screen.getByPlaceholderText("0")).toHaveValue(150.5));
      expect(screen.getByPlaceholderText("e.g. Coffee, Swiggy")).toHaveValue("Chai");
      expect(screen.getByText("Auto-filled from AI — verify below")).toBeInTheDocument();
      expect(screen.queryByText("AI is reading your screenshot…")).not.toBeInTheDocument();
    });

    it("falls back to manual input when parsing fails", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const { container } = renderComponent();

      mockApi.post.mockRejectedValue(new Error("AI down"));
      selectGalleryFile(container, makeFile());

      await waitFor(() =>
        expect(screen.getByText("Couldn't auto-read this one — type it below")).toBeInTheDocument()
      );
      expect(screen.getByPlaceholderText("0")).toHaveValue(null);
      expect(screen.getByPlaceholderText("e.g. Coffee, Swiggy")).toHaveValue("");
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe("Review details editing", () => {
    it("lets the user edit the amount", () => {
      renderComponent();
      const amountInput = screen.getByPlaceholderText("0");
      fireEvent.change(amountInput, { target: { value: "250.75" } });
      expect(amountInput).toHaveValue(250.75);
    });

    it("lets the user edit the title", () => {
      renderComponent();
      const titleInput = screen.getByPlaceholderText("e.g. Coffee, Swiggy");
      fireEvent.change(titleInput, { target: { value: "Swiggy dinner" } });
      expect(titleInput).toHaveValue("Swiggy dinner");
    });

    it("shows a clear-title button once a title is typed and clears it", () => {
      renderComponent();
      const titleInput = screen.getByPlaceholderText("e.g. Coffee, Swiggy");

      expect(screen.queryByRole("button", { name: "Clear title" })).not.toBeInTheDocument();
      fireEvent.change(titleInput, { target: { value: "Swiggy dinner" } });

      fireEvent.click(screen.getByRole("button", { name: "Clear title" }));
      // Re-query: the framer-motion stub remounts subtrees on every render,
      // so the original input node is replaced even though the modal stays open
      expect(screen.getByPlaceholderText("e.g. Coffee, Swiggy")).toHaveValue("");
      expect(screen.queryByRole("button", { name: "Clear title" })).not.toBeInTheDocument();
    });
  });

  describe("Expense type selection", () => {
    it("defaults to personal", () => {
      renderComponent();
      expect(screen.getByText("Personal").closest("button")).toHaveClass("bg-emerald-500/10");
      expect(screen.getByText("Group").closest("button")).not.toHaveClass("bg-indigo-500/10");
      expect(screen.getByText("Friend").closest("button")).not.toHaveClass("bg-amber-500/10");
      expect(screen.getByRole("button", { name: /Add Personal/ })).toBeInTheDocument();
    });

    it("highlights the group button when selected", () => {
      renderComponent();
      fireEvent.click(screen.getByText("Group"));
      expect(screen.getByText("Group").closest("button")).toHaveClass("bg-indigo-500/10");
      expect(screen.getByText("Personal").closest("button")).not.toHaveClass("bg-emerald-500/10");
    });

    it("highlights the friend button when selected", () => {
      renderComponent();
      fireEvent.click(screen.getByText("Friend"));
      expect(screen.getByText("Friend").closest("button")).toHaveClass("bg-amber-500/10");
    });

    it("resets group/friend selections when the type changes", async () => {
      const { container } = renderComponent();
      mockApi.get.mockImplementation((url) => {
        if (url === `/user/test-user-id`) {
          return Promise.resolve({
            status: 200,
            data: {
              user: {
                friends: [
                  { friend: { _id: "f1", username: "Alice" } },
                  { friend: { _id: "f2", username: "Bob" } },
                ],
              },
            },
          });
        }
        return Promise.reject(new Error(`unexpected GET ${url}`));
      });

      fireEvent.click(screen.getByText("Friend"));
      await waitFor(() => expect(screen.getByText("Alice")).toBeInTheDocument());
      fireEvent.click(screen.getByText("Alice").closest("button"));
      expect(screen.getByText("(1 selected)")).toBeInTheDocument();

      fireEvent.click(screen.getByText("Personal"));
      expect(screen.queryByText(/Split With/)).not.toBeInTheDocument();

      // Returning to friend reuses the cached list and starts with no selection
      fireEvent.click(screen.getByText("Friend"));
      expect(screen.getByText("Alice")).toBeInTheDocument();
      expect(screen.queryByText("(1 selected)")).not.toBeInTheDocument();
      expect(
        mockApi.get.mock.calls.filter(([url]) => url === "/user/test-user-id")
      ).toHaveLength(1);
    });
  });

  describe("Group picker", () => {
    const setupGroupsApi = (groups) => {
      mockApi.get.mockImplementation((url) => {
        if (url === "/group/user-groups/test-user-id") {
          return Promise.resolve({ status: 200, data: groups });
        }
        return Promise.reject(new Error(`unexpected GET ${url}`));
      });
    };

    it("lazy-loads the user's groups when the group type is chosen", async () => {
      setupGroupsApi([]);
      renderComponent();

      expect(mockApi.get).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText("Group"));

      await waitFor(() =>
        expect(mockApi.get).toHaveBeenCalledWith("/group/user-groups/test-user-id")
      );
    });

    it("shows a spinner while groups are loading", async () => {
      mockApi.get.mockImplementation(() => new Promise(() => {})); // never settles
      renderComponent();

      fireEvent.click(screen.getByText("Group"));
      expect(screen.getByText("Pick a Group")).toBeInTheDocument();
      expect(screen.getByTestId("loader-icon")).toBeInTheDocument();
    });

    it("renders group rows with name and member count", async () => {
      setupGroupsApi([
        { _id: "g1", name: "Goa Trip", members: [{ _id: "m1" }, { _id: "m2" }] },
        { _id: "g2", name: "Flat", members: [] },
      ]);
      renderComponent();

      fireEvent.click(screen.getByText("Group"));
      await waitFor(() => expect(screen.getByText("Goa Trip")).toBeInTheDocument());

      expect(screen.getByText("Flat")).toBeInTheDocument();
      expect(screen.getByText("2 members")).toBeInTheDocument();
      expect(screen.getByText("0 members")).toBeInTheDocument();
    });

    it("shows the empty state when the user has no groups", async () => {
      setupGroupsApi([]);
      renderComponent();

      fireEvent.click(screen.getByText("Group"));
      await waitFor(() =>
        expect(
          screen.getByText("No groups yet — create one from the +Group button.")
        ).toBeInTheDocument()
      );
    });

    it("highlights the selected group", async () => {
      setupGroupsApi([{ _id: "g1", name: "Goa Trip", members: [] }]);
      renderComponent();

      fireEvent.click(screen.getByText("Group"));
      await waitFor(() => expect(screen.getByText("Goa Trip")).toBeInTheDocument());

      const row = screen.getByText("Goa Trip").closest("button");
      expect(row).not.toHaveClass("border-indigo-500/50");

      fireEvent.click(row);
      expect(screen.getByText("Goa Trip").closest("button")).toHaveClass(
        "border-indigo-500/50"
      );
      expect(
        screen.getByText("Goa Trip").closest("button").querySelector('[data-testid="check-circle-icon"]')
      ).not.toBeNull();
    });
  });

  describe("Friend picker", () => {
    const setupFriendsApi = (friends) => {
      mockApi.get.mockImplementation((url) => {
        if (url === "/user/test-user-id") {
          return Promise.resolve({ status: 200, data: { user: { friends } } });
        }
        return Promise.reject(new Error(`unexpected GET ${url}`));
      });
    };

    it("lazy-loads the user's friends when the friend type is chosen", async () => {
      setupFriendsApi([]);
      renderComponent();

      expect(mockApi.get).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText("Friend"));

      await waitFor(() => expect(mockApi.get).toHaveBeenCalledWith("/user/test-user-id"));
    });

    it("shows a spinner while friends are loading", async () => {
      mockApi.get.mockImplementation(() => new Promise(() => {})); // never settles
      renderComponent();

      fireEvent.click(screen.getByText("Friend"));
      expect(screen.getByText(/Split With/)).toBeInTheDocument();
      expect(screen.getByTestId("loader-icon")).toBeInTheDocument();
    });

    it("renders friend rows with the username initial as avatar", async () => {
      setupFriendsApi([
        { friend: { _id: "f1", username: "Alice", profilePhotoUrl: null } },
        { friend: { _id: "f2", username: "Bob", profilePhotoUrl: "http://x/b.jpg" } },
      ]);
      renderComponent();

      fireEvent.click(screen.getByText("Friend"));
      await waitFor(() => expect(screen.getByText("Alice")).toBeInTheDocument());

      expect(screen.getByText("Bob")).toBeInTheDocument();
      expect(screen.getByText("A")).toBeInTheDocument(); // initial fallback avatar
      // alt="" images are presentational; query by container instead of role
      const bobRow = screen.getByText("Bob").closest("button");
      const photo = bobRow.querySelector("img");
      expect(photo).toHaveAttribute("src", "http://x/b.jpg");
    });

    it("shows the empty state when the user has no friends", async () => {
      setupFriendsApi([]);
      renderComponent();

      fireEvent.click(screen.getByText("Friend"));
      await waitFor(() =>
        expect(
          screen.getByText("No friends yet — add one from the +Friend button.")
        ).toBeInTheDocument()
      );
    });

    it("toggles friend selection and shows the selected count", async () => {
      setupFriendsApi([
        { friend: { _id: "f1", username: "Alice" } },
        { friend: { _id: "f2", username: "Bob" } },
      ]);
      renderComponent();

      fireEvent.click(screen.getByText("Friend"));
      await waitFor(() => expect(screen.getByText("Alice")).toBeInTheDocument());

      const aliceRow = screen.getByText("Alice").closest("button");
      expect(aliceRow).not.toHaveClass("border-amber-500/50");

      fireEvent.click(aliceRow);
      expect(screen.getByText("(1 selected)")).toBeInTheDocument();
      expect(screen.getByText("Alice").closest("button")).toHaveClass("border-amber-500/50");

      fireEvent.click(screen.getByText("Bob").closest("button"));
      expect(screen.getByText("(2 selected)")).toBeInTheDocument();

      fireEvent.click(screen.getByText("Alice").closest("button"));
      expect(screen.getByText("(1 selected)")).toBeInTheDocument();
    });
  });

  describe("Submit validation", () => {
    it("blocks submission without a screenshot", async () => {
      renderComponent();
      fireEvent.click(screen.getByRole("button", { name: /Add Personal/ }));

      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith("Pick a screenshot first")
      );
      expect(props.onClose).not.toHaveBeenCalled();
    });

    it("blocks submission when the amount is empty", async () => {
      const { container } = renderComponent();
      await selectFileAndWait(container);

      fireEvent.click(screen.getByRole("button", { name: /Add Personal/ }));
      await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Amount is required"));
    });

    it("blocks submission when the amount is zero", async () => {
      const { container } = renderComponent();
      await selectFileAndWait(container);
      fireEvent.change(screen.getByPlaceholderText("0"), { target: { value: "0" } });
      fireEvent.change(screen.getByPlaceholderText("e.g. Coffee, Swiggy"), {
        target: { value: "Chai" },
      });

      fireEvent.click(screen.getByRole("button", { name: /Add Personal/ }));
      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith("Amount must be greater than zero")
      );
    });

    it("blocks submission when the title is empty", async () => {
      const { container } = renderComponent();
      await selectFileAndWait(container);
      fireEvent.change(screen.getByPlaceholderText("0"), { target: { value: "100" } });

      fireEvent.click(screen.getByRole("button", { name: /Add Personal/ }));
      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith("Add a title or payee name")
      );
    });

    it("blocks the friend handoff when no friend is selected", async () => {
      const { container } = renderComponent();
      await selectFileAndWait(container);
      fireEvent.change(screen.getByPlaceholderText("0"), { target: { value: "100" } });
      fireEvent.change(screen.getByPlaceholderText("e.g. Coffee, Swiggy"), {
        target: { value: "Chai" },
      });
      mockApi.get.mockResolvedValue({ status: 200, data: { user: { friends: [] } } });

      fireEvent.click(screen.getByText("Friend"));
      await waitFor(() =>
        expect(
          screen.getByText("No friends yet — add one from the +Friend button.")
        ).toBeInTheDocument()
      );
      fireEvent.click(screen.getByRole("button", { name: /Split with Friend/ }));

      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith("Pick at least one friend to split with")
      );
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("blocks the group handoff when no group is selected", async () => {
      const { container } = renderComponent();
      await selectFileAndWait(container);
      fireEvent.change(screen.getByPlaceholderText("0"), { target: { value: "100" } });
      fireEvent.change(screen.getByPlaceholderText("e.g. Coffee, Swiggy"), {
        target: { value: "Chai" },
      });
      mockApi.get.mockResolvedValue({ status: 200, data: [] });

      fireEvent.click(screen.getByText("Group"));
      await waitFor(() =>
        expect(
          screen.getByText("No groups yet — create one from the +Group button.")
        ).toBeInTheDocument()
      );
      fireEvent.click(screen.getByRole("button", { name: /Add to Group/ }));

      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith("Pick a group for this expense")
      );
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe("Personal submit", () => {
    const setupHappyPath = async (container) => {
      mockApi.post.mockImplementation((url) => {
        if (url === "/expenses/personal/parse-image") {
          return Promise.resolve({ status: 200, data: { amount: "150.5", title: "Chai" } });
        }
        if (url === "/expenses/personal") {
          return Promise.resolve({ status: 201, data: {} });
        }
        return Promise.reject(new Error(`unexpected POST ${url}`));
      });
      selectGalleryFile(container, makeFile());
      await waitFor(() => expect(screen.getByPlaceholderText("0")).toHaveValue(150.5));
    };

    it("posts a multipart personal expense, toasts, closes and navigates", async () => {
      const { container } = renderComponent();
      const file = makeFile();
      mockApi.post.mockImplementation((url) => {
        if (url === "/expenses/personal/parse-image") {
          return Promise.resolve({ status: 200, data: { amount: "150.5", title: "Chai" } });
        }
        if (url === "/expenses/personal") {
          return Promise.resolve({ status: 201, data: {} });
        }
        return Promise.reject(new Error(`unexpected POST ${url}`));
      });
      selectGalleryFile(container, file);
      await waitFor(() => expect(screen.getByPlaceholderText("0")).toHaveValue(150.5));

      fireEvent.click(screen.getByRole("button", { name: /Add Personal/ }));

      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/personal-expenses"));
      expect(mockApi.post).toHaveBeenCalledTimes(2);

      const [url, formData, config] = mockApi.post.mock.calls[1];
      expect(url).toBe("/expenses/personal");
      expect(formData).toBeInstanceOf(FormData);
      expect(formData.get("description")).toBe("Chai");
      expect(formData.get("amount")).toBe("150.5");
      expect(new Date(formData.get("date")).toString()).not.toBe("Invalid Date");
      expect(formData.get("image")).toBe(file);
      expect(config).toEqual({ headers: { "Content-Type": "multipart/form-data" } });

      expect(mockToast.success).toHaveBeenCalledWith("₹150.50 added as a personal expense");
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it("disables the submit button while the request is in flight", async () => {
      const { container } = renderComponent();
      const pending = deferred();
      mockApi.post.mockImplementation((url) => {
        if (url === "/expenses/personal/parse-image") {
          return Promise.resolve({ status: 200, data: { amount: "150.5", title: "Chai" } });
        }
        return pending.promise;
      });
      selectGalleryFile(container, makeFile());
      await waitFor(() => expect(screen.getByPlaceholderText("0")).toHaveValue(150.5));

      fireEvent.click(screen.getByRole("button", { name: /Add Personal/ }));
      // Re-query: the framer-motion stub remounts subtrees on every render,
      // so the button node captured before the click is stale
      await waitFor(() =>
        expect(screen.getByRole("button", { name: /Add Personal/ })).toBeDisabled()
      );
      expect(screen.getByTestId("loader-icon")).toBeInTheDocument();

      await act(async () => {
        pending.resolve({ status: 201, data: {} });
      });
      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/personal-expenses"));
      expect(screen.getByRole("button", { name: /Add Personal/ })).toBeEnabled();
    });

    it("toasts the API error message when creation fails", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const { container } = renderComponent();
      mockApi.post.mockImplementation((url) => {
        if (url === "/expenses/personal/parse-image") {
          return Promise.resolve({ status: 200, data: { amount: "150.5", title: "Chai" } });
        }
        return Promise.reject({ response: { data: { message: "Server exploded" } } });
      });
      selectGalleryFile(container, makeFile());
      await waitFor(() => expect(screen.getByPlaceholderText("0")).toHaveValue(150.5));

      fireEvent.click(screen.getByRole("button", { name: /Add Personal/ }));

      await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Server exploded"));
      expect(props.onClose).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalled();
    });

    it("toasts a generic message when the error has no response body", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const { container } = renderComponent();
      mockApi.post.mockImplementation((url) => {
        if (url === "/expenses/personal/parse-image") {
          return Promise.resolve({ status: 200, data: { amount: "150.5", title: "Chai" } });
        }
        return Promise.reject(new Error("network down"));
      });
      selectGalleryFile(container, makeFile());
      await waitFor(() => expect(screen.getByPlaceholderText("0")).toHaveValue(150.5));

      fireEvent.click(screen.getByRole("button", { name: /Add Personal/ }));

      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith("Failed to add expense")
      );
      expect(props.onClose).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe("Group submit", () => {
    const groupFromList = { _id: "g1", name: "Goa Trip", members: [{ _id: "m1", username: "Ash" }] };

    const setupToGroupSubmit = async (container) => {
      mockApi.post.mockImplementation((url) => {
        if (url === "/expenses/personal/parse-image") {
          return Promise.resolve({ status: 200, data: { amount: "150.5", title: "Chai" } });
        }
        return Promise.reject(new Error(`unexpected POST ${url}`));
      });
      mockApi.get.mockImplementation((url) => {
        if (url === "/group/user-groups/test-user-id") {
          return Promise.resolve({ status: 200, data: [groupFromList] });
        }
        if (url === "http://api.test/group/get-group/g1") {
          return Promise.resolve({
            status: 200,
            data: {
              _id: "g1",
              name: "Goa Trip (fresh)",
              members: [
                { _id: "m1", username: "Ash" },
                { _id: "m2", username: "Riya", extra: "dropped" },
              ],
            },
          });
        }
        return Promise.reject(new Error(`unexpected GET ${url}`));
      });

      selectGalleryFile(container, makeFile());
      await waitFor(() => expect(screen.getByPlaceholderText("0")).toHaveValue(150.5));

      fireEvent.click(screen.getByText("Group"));
      await waitFor(() => expect(screen.getByText("Goa Trip")).toBeInTheDocument());
      fireEvent.click(screen.getByText("Goa Trip").closest("button"));
    };

    it("stores group metadata and navigates to the add-expense screen", async () => {
      const { container } = renderComponent();
      await setupToGroupSubmit(container);
      await flushReader(); // let FileReader produce the base64 data URL

      fireEvent.click(screen.getByRole("button", { name: /Add to Group/ }));

      await waitFor(() =>
        expect(mockNavigate).toHaveBeenCalledWith(
          "/add-expense",
          expect.objectContaining({
            state: expect.objectContaining({
              propGroupId: "g1",
              prefillTitle: "Chai",
              prefillAmount: "150.5",
              prefillImage: expect.stringMatching(/^data:/),
            }),
          })
        )
      );

      expect(mockApi.get).toHaveBeenCalledWith("http://api.test/group/get-group/g1");
      expect(JSON.parse(localStorage.getItem("currentGroup"))).toEqual({
        _id: "g1",
        name: "Goa Trip (fresh)",
        members: [
          { _id: "m1", username: "Ash" },
          { _id: "m2", username: "Riya", extra: "dropped" },
        ],
      });
      expect(JSON.parse(localStorage.getItem("tripMembers"))).toEqual([
        { _id: "m1", username: "Ash" },
        { _id: "m2", username: "Riya" },
      ]);
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it("falls back to the list group when the metadata fetch fails", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const { container } = renderComponent();
      mockApi.post.mockImplementation((url) => {
        if (url === "/expenses/personal/parse-image") {
          return Promise.resolve({ status: 200, data: { amount: "150.5", title: "Chai" } });
        }
        return Promise.reject(new Error(`unexpected POST ${url}`));
      });
      mockApi.get.mockImplementation((url) => {
        if (url === "/group/user-groups/test-user-id") {
          return Promise.resolve({ status: 200, data: [groupFromList] });
        }
        return Promise.reject(new Error("metadata fetch failed"));
      });

      selectGalleryFile(container, makeFile());
      await waitFor(() => expect(screen.getByPlaceholderText("0")).toHaveValue(150.5));
      fireEvent.click(screen.getByText("Group"));
      await waitFor(() => expect(screen.getByText("Goa Trip")).toBeInTheDocument());
      fireEvent.click(screen.getByText("Goa Trip").closest("button"));

      fireEvent.click(screen.getByRole("button", { name: /Add to Group/ }));

      await waitFor(() =>
        expect(mockNavigate).toHaveBeenCalledWith(
          "/add-expense",
          expect.objectContaining({
            state: expect.objectContaining({ propGroupId: "g1" }),
          })
        )
      );
      expect(JSON.parse(localStorage.getItem("currentGroup"))).toEqual(groupFromList);
      expect(errorSpy).toHaveBeenCalled();
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("Friend submit", () => {
    const setupToFriendSubmit = async (container) => {
      mockApi.post.mockImplementation((url) => {
        if (url === "/expenses/personal/parse-image") {
          return Promise.resolve({ status: 200, data: { amount: "150.5", title: "Chai" } });
        }
        return Promise.reject(new Error(`unexpected POST ${url}`));
      });
      mockApi.get.mockImplementation((url) => {
        if (url === "/user/test-user-id") {
          return Promise.resolve({
            status: 200,
            data: {
              user: {
                friends: [
                  { friend: { _id: "f1", username: "Alice" } },
                  { friend: { _id: "f2", username: "Bob" } },
                ],
              },
            },
          });
        }
        return Promise.reject(new Error(`unexpected GET ${url}`));
      });

      selectGalleryFile(container, makeFile());
      await waitFor(() => expect(screen.getByPlaceholderText("0")).toHaveValue(150.5));

      fireEvent.click(screen.getByText("Friend"));
      await waitFor(() => expect(screen.getByText("Alice")).toBeInTheDocument());
      fireEvent.click(screen.getByText("Alice").closest("button"));
    };

    it("stores the prefill payload and navigates to the quick-add modal", async () => {
      const { container } = renderComponent();
      await setupToFriendSubmit(container);
      await flushReader(); // let FileReader produce the base64 data URL

      fireEvent.click(screen.getByRole("button", { name: /Split with Friend/ }));

      await waitFor(() =>
        expect(mockNavigate).toHaveBeenCalledWith("/dashboard?quickAdd=true")
      );

      const prefill = JSON.parse(sessionStorage.getItem("quickAddPrefill"));
      expect(prefill).toEqual({
        mode: "friends",
        description: "Chai",
        amount: "150.5",
        friends: ["f1"],
        image: expect.stringMatching(/^data:/),
      });
      expect(props.onClose).toHaveBeenCalledTimes(1);
      // Friend path hands off without any network call
      expect(mockApi.post).toHaveBeenCalledTimes(1); // parse-image only
    });

    it("navigates without prefill (with an error toast) when storage fails", async () => {
      const setItemSpy = vi
        .spyOn(Storage.prototype, "setItem")
        .mockImplementation(() => {
          throw new Error("QuotaExceeded");
        });
      const { container } = renderComponent();
      await setupToFriendSubmit(container);

      fireEvent.click(screen.getByRole("button", { name: /Split with Friend/ }));

      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith(
          "Could not save your details. Please try again."
        )
      );
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard?quickAdd=true");
      expect(props.onClose).toHaveBeenCalledTimes(1);
      setItemSpy.mockRestore();
    });
  });

  describe("Closing and resetting", () => {
    it("calls onClose and resets all fields when the header Close is clicked", async () => {
      const { container } = renderComponent();
      mockApi.get.mockImplementation((url) => {
        if (url === "/user/test-user-id") {
          return Promise.resolve({
            status: 200,
            data: { user: { friends: [{ friend: { _id: "f1", username: "Alice" } }] } },
          });
        }
        return Promise.reject(new Error(`unexpected GET ${url}`));
      });
      await selectFileAndWait(container, { amount: "150.5", title: "Chai" });
      fireEvent.click(screen.getByText("Friend"));
      await waitFor(() => expect(screen.getByText("Alice")).toBeInTheDocument());

      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      expect(props.onClose).toHaveBeenCalledTimes(1);
      // Back to the pristine picker state even though the parent kept it open
      expect(screen.getByText(/Take a photo/)).toBeInTheDocument();
      expect(screen.queryByAltText("UPI screenshot")).not.toBeInTheDocument();
      expect(screen.getByPlaceholderText("0")).toHaveValue(null);
      expect(screen.getByPlaceholderText("e.g. Coffee, Swiggy")).toHaveValue("");
      expect(screen.getByRole("button", { name: /Add Personal/ })).toBeInTheDocument();
      expect(screen.queryByText(/Split With/)).not.toBeInTheDocument();
    });

    it("calls onClose when the backdrop is clicked", () => {
      const { container } = renderComponent();
      fireEvent.click(container.querySelector(".backdrop-blur-sm"));
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it("calls onClose when the Cancel button is clicked", () => {
      renderComponent();
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });
  });
});
