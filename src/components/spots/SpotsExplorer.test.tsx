import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicSpotSummary } from "@/features/spots/spot.types";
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
  default: ({ href, children }: React.ComponentProps<"a">) => (
    <a href={href}>{children}</a>
  ),
}));

const commonSpot = {
  id: "spot-1",
  title: "River ledge",
  slug: "river-ledge",
  city: "Bucharest",
  difficulty: 3,
  sportTypes: ["skate"],
  spotTypes: ["ledge"],
} satisfies PublicSpotSummary;

describe("SpotsExplorer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => vi.unstubAllEnvs());

  it("links sample cards to details while keeping them read-only", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
    const { rerender } = render(<PublicSpotsSidebar spots={[commonSpot]} />);
    expect(screen.getByRole("link", { name: "River ledge" })).toHaveAttribute(
      "href",
      "/spots/river-ledge",
    );

    rerender(
      <AdminSpotsSidebar>
        <SpotsList
          mode="admin"
          spots={[{ ...commonSpot, status: "published" }]}
        />
      </AdminSpotsSidebar>,
    );
    expect(screen.getByText("Sample spots · Read only")).toBeVisible();
    expect(screen.getByText("published")).toBeVisible();
    const title = screen.getByRole("link", { name: "River ledge" });
    expect(title).toHaveAttribute("href", "/spots/river-ledge");
    expect(title).toHaveAttribute("target", "_blank");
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

  it("highlights the admin row for keyboard actions and clears it when the wizard opens", () => {
    const spot = {
      ...commonSpot,
      status: "draft" as const,
      latitude: 50,
      longitude: 30,
    };
    const list = <SpotsList mode="admin" spots={[spot]} />;
    const { rerender } = render(
      <SpotsExplorer mode="admin" spots={[spot]} sidebar={list} />,
    );
    const row = screen.getByRole("listitem");
    fireEvent.focus(screen.getByRole("link", { name: "Edit" }));
    expect(row).toHaveAttribute("data-highlighted");
    fireEvent.blur(screen.getByRole("link", { name: "Edit" }));
    expect(row).not.toHaveAttribute("data-highlighted");
    fireEvent.mouseEnter(row);
    expect(row).toHaveAttribute("data-highlighted");
    rerender(<SpotsExplorer mode="admin" spots={[spot]} sidebar={<form />} />);
    rerender(<SpotsExplorer mode="admin" spots={[spot]} sidebar={list} />);
    expect(screen.getByRole("listitem")).not.toHaveAttribute(
      "data-highlighted",
    );
  });

  it("forgets a focused spot that leaves the results while another spot is hovered", () => {
    const ledge = { ...commonSpot, latitude: 50, longitude: 30 };
    const rail = { ...ledge, id: "spot-2", title: "Rail", slug: "rail" };
    const explorer = (spots: (typeof ledge)[]) => (
      <SpotsExplorer
        spots={spots}
        sidebar={<PublicSpotsSidebar spots={spots} />}
      />
    );
    const { rerender } = render(explorer([ledge, rail]));
    const [first, second] = screen.getAllByRole("listitem");
    fireEvent.focus(screen.getByRole("link", { name: ledge.title }));
    expect(first).toHaveAttribute("data-highlighted");
    fireEvent.mouseEnter(second);
    rerender(explorer([rail]));
    expect(second).toHaveAttribute("data-highlighted");
    rerender(explorer([ledge, rail]));
    fireEvent.mouseLeave(second);
    expect(screen.getAllByRole("listitem")[0]).not.toHaveAttribute(
      "data-highlighted",
    );
  });

  it("selects an admin card by keyboard without selecting on Edit or Archive", async () => {
    const user = userEvent.setup();
    const rail = {
      ...commonSpot,
      status: "draft" as const,
      latitude: 50,
      longitude: 30,
    };
    const spots = [rail, { ...rail, id: "spot-2", title: "Plaza" }];
    vi.stubGlobal("confirm", vi.fn().mockReturnValue(false));
    render(
      <SpotsExplorer
        mode="admin"
        spots={spots}
        sidebar={<SpotsList mode="admin" spots={spots} />}
      />,
    );
    const [first, second] = screen.getAllByRole("listitem");
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Select River ledge on map" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(first).toHaveAttribute("aria-current", "true");
    const edit = screen.getAllByRole("link", { name: "Edit" })[1];
    edit.addEventListener("click", (event) => event.preventDefault());
    await user.click(edit);
    await user.click(screen.getAllByRole("button", { name: "Archive" })[1]);
    expect(first).toHaveAttribute("aria-current", "true");
    expect(second).not.toHaveAttribute("aria-current");
    expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled();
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
    expect(screen.queryByRole("link", { name: "River ledge" })).toBeNull();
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
