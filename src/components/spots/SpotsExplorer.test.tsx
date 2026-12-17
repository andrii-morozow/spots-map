import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SpotsExplorer } from "./SpotsExplorer";
import { AdminSpotsSidebar } from "./AdminSpotsSidebar";
import { PublicSpotsSidebar } from "./PublicSpotsSidebar";
import { SpotsList } from "./spots-list/SpotsList";

const mocks = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock("@/components/map/SpotsMap", () => ({ SpotsMap: () => null }));
vi.mock("@/components/auth/account-button", () => ({
  AccountButton: () => <button>Account</button>,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const commonSpot = {
  id: "spot-1",
  title: "River ledge",
  slug: "river-ledge",
  city: "Bucharest",
  difficulty: 3,
  sportTypes: ["skate"] as ["skate"],
  spotTypes: ["ledge"] as ["ledge"],
};

describe("SpotsExplorer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => vi.unstubAllEnvs());

  it("keeps Create spot available while sample cards are read-only", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
    const { rerender } = render(<PublicSpotsSidebar spots={[commonSpot]} />);
    expect(screen.getByText("River ledge")).toBeVisible();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    rerender(
      <AdminSpotsSidebar>
        <SpotsList mode="admin" spots={[{ ...commonSpot, status: "draft" }]} />
      </AdminSpotsSidebar>,
    );
    expect(screen.getByText("Sample spots · Read only")).toBeVisible();
    expect(screen.getByText("draft")).toBeVisible();
    expect(screen.getByRole("link", { name: "Create spot" })).toHaveAttribute(
      "href",
      "/admin/spots/new",
    );
    expect(
      screen.queryByRole("link", { name: "Edit" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Archive" }),
    ).not.toBeInTheDocument();
  });

  it("keeps public cards free of admin status and actions", () => {
    render(
      <SpotsExplorer sidebar={<PublicSpotsSidebar spots={[commonSpot]} />} />,
    );

    expect(screen.getByRole("link", { name: "River ledge" })).toHaveAttribute(
      "href",
      "/spots/river-ledge",
    );
    expect(screen.getByText("Bucharest")).toBeInTheDocument();
    expect(screen.getByText("skate")).toBeInTheDocument();
    expect(screen.getByText("ledge")).toBeInTheDocument();
    expect(screen.queryByText("draft")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /archive|create spot/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Edit" }),
    ).not.toBeInTheDocument();
  });

  it("shows admin status and route actions, then refreshes after archiving", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("confirm", vi.fn().mockReturnValue(true));
    render(
      <SpotsExplorer
        sidebar={
          <AdminSpotsSidebar>
            <SpotsList
              mode="admin"
              spots={[{ ...commonSpot, status: "draft" }]}
            />
          </AdminSpotsSidebar>
        }
      />,
    );

    expect(screen.getByText("draft")).toBeInTheDocument();
    const header = screen
      .getByRole("heading", { name: "All spots" })
      .closest("header");
    expect(header).toContainElement(
      screen.getByRole("button", { name: "Account" }),
    );
    expect(screen.getByRole("link", { name: "Create spot" })).toHaveAttribute(
      "href",
      "/admin/spots/new",
    );
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/admin/spots/spot-1/edit",
    );

    fireEvent.click(screen.getByRole("button", { name: "Archive" }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/admin/spots/spot-1", {
        method: "DELETE",
      }),
    );
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
  });

  it("renders empty, error and accessible skeleton states", () => {
    const { rerender } = render(
      <SpotsExplorer sidebar={<PublicSpotsSidebar spots={[]} />} />,
    );
    expect(screen.getByText("No spots found.")).toBeInTheDocument();
    rerender(
      <SpotsExplorer
        sidebar={
          <PublicSpotsSidebar
            spots={[]}
            state="error"
            errorMessage="Could not load"
          />
        }
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load");
    rerender(
      <SpotsExplorer
        sidebar={<PublicSpotsSidebar spots={[]} state="loading" />}
      />,
    );
    const loading = screen.getByRole("status");
    expect(loading).toHaveTextContent("Loading spots");
    expect(
      loading.querySelector('[aria-hidden="true"] [data-slot="skeleton"]'),
    ).toBeInTheDocument();
  });
});
