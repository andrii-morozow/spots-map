import type { ReactNode } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminPage from "./page";
import AdminExplorerLayout from "./layout";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  redirectToSignIn: vi.fn(() => {
    throw new Error("Redirect to Clerk sign-in");
  }),
  fetch: vi.fn<typeof fetch>(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }));
vi.mock("@clerk/nextjs", () => ({
  SignOutButton: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/map/SpotsMap", () => import("@/mocks/spots-map"));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/",
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/components/auth/account-button", () => ({
  AccountButton: () => null,
}));

describe("admin access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", mocks.fetch.mockReset());
    vi.stubEnv("ADMIN_USER_ID", "user_admin");
    mocks.auth.mockResolvedValue({
      userId: "user_admin",
      redirectToSignIn: mocks.redirectToSignIn,
    });
    const data = ["draft", "published", "archived"].map((status) => ({
      id: status,
      title: `Spot ${status}`,
      slug: `spot-${status}`,
      city: null,
      difficulty: null,
      sportTypes: [],
      spotTypes: [],
      status,
    }));
    mocks.fetch.mockImplementation(async () => Response.json({ data }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("loads all statuses in the admin map viewport", async () => {
    render(await AdminExplorerLayout({ children: await AdminPage() }));
    const sidebar = within(screen.getByRole("complementary"));
    expect(sidebar.getByRole("heading", { name: "All spots" })).toBeVisible();
    expect(await sidebar.findByText("Spot draft")).toBeVisible();
    expect(sidebar.getByRole("status")).toHaveTextContent("3 spots loaded");
    expect(sidebar.getByText("Spot published")).toBeVisible();
    expect(sidebar.getByText("Spot archived")).toBeVisible();
    expect(screen.getByRole("region", { name: "Map" })).toBeVisible();
    expect(mocks.redirectToSignIn).not.toHaveBeenCalled();
    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/spots/?bbox=51,50,31,30",
      { signal: expect.any(AbortSignal) },
    );
  });

  it("shows the zoom hint when the admin viewport is truncated", async () => {
    const spot = {
      id: "1",
      title: "Rail",
      status: "draft",
      sportTypes: [],
      spotTypes: [],
    };
    mocks.fetch.mockResolvedValueOnce(
      Response.json({ data: [spot], meta: { truncated: true } }),
    );
    render(await AdminExplorerLayout({ children: await AdminPage() }));
    expect(await screen.findByText("Rail")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Zoom in to see more.",
    );
  });

  it("reloads the same viewport after archiving a spot", async () => {
    vi.stubGlobal("confirm", () => true);
    const spot = { id: "1", title: "Ledge", sportTypes: [], spotTypes: [] };
    const refresh = Promise.withResolvers<Response>();
    mocks.fetch
      .mockResolvedValueOnce(
        Response.json({ data: [{ ...spot, status: "draft" }] }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockReturnValueOnce(refresh.promise);
    render(await AdminExplorerLayout({ children: await AdminPage() }));
    fireEvent.click(await screen.findByRole("button", { name: "Archive" }));

    expect(await screen.findByText(/Refreshing/)).toBeVisible();
    expect(screen.getByText("Ledge")).toBeVisible();
    expect(screen.getByRole("button", { name: "Archive" })).toBeDisabled();
    await act(async () =>
      refresh.resolve(
        Response.json({ data: [{ ...spot, status: "archived" }] }),
      ),
    );
    expect(await screen.findByText("archived")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Archive" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Refreshing/)).not.toBeInTheDocument();
    expect(screen.getByText("Ledge")).toBeVisible();
    expect(mocks.fetch.mock.calls[2][0]).toBe(
      "/api/admin/spots/?bbox=51,50,31,30",
    );
  });

  it("redirects signed-out visitors before rendering the shell or loading spots", async () => {
    mocks.auth.mockResolvedValue({
      userId: null,
      redirectToSignIn: mocks.redirectToSignIn,
    });

    await expect(AdminExplorerLayout({ children: null })).rejects.toThrow(
      "Redirect to Clerk sign-in",
    );
    await expect(AdminPage()).rejects.toThrow("Redirect to Clerk sign-in");
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it("uses the purple error style for a failed spot list query", async () => {
    mocks.fetch.mockRejectedValueOnce(new Error("Database unavailable"));
    render(await AdminExplorerLayout({ children: await AdminPage() }));

    const alert = await within(screen.getByRole("complementary")).findByRole(
      "alert",
    );
    expect(alert).toHaveTextContent(
      "Spots could not be loaded. Move the map to try again.",
    );
    expect(alert).toHaveClass("text-error");
  });

  it("denies unlisted users before loading spots", async () => {
    mocks.auth.mockResolvedValue({
      userId: "user_other",
      redirectToSignIn: mocks.redirectToSignIn,
    });
    render(await AdminExplorerLayout({ children: await AdminPage() }));
    expect(
      screen.getByRole("heading", { name: "Admin access required" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeVisible();
    expect(mocks.redirectToSignIn).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("region", { name: "Map" }),
    ).not.toBeInTheDocument();
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("shows unavailable when admin configuration is missing", async () => {
    vi.stubEnv("ADMIN_USER_ID", undefined);
    render(await AdminExplorerLayout({ children: await AdminPage() }));
    expect(mocks.auth).not.toHaveBeenCalled();
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(
      screen.getByRole("heading", { name: "Admin is temporarily unavailable" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Map" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
