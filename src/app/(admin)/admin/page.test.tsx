import type { ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminPage from "./page";
import AdminExplorerLayout from "./layout";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  listAdminSpots: vi.fn(),
}));

vi.mock("@/server/auth/require-admin", () => ({
  requireAdmin: mocks.requireAdmin,
}));
vi.mock("@clerk/nextjs", () => ({
  SignOutButton: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/features/spots/server/spot.service", () => ({
  listAdminSpots: mocks.listAdminSpots,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/components/auth/account-button", () => ({
  AccountButton: () => null,
}));

describe("admin access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("ADMIN_USER_ID", "user_admin");
    mocks.requireAdmin.mockResolvedValue({
      ok: true,
      actor: { userId: "user_admin" },
    });
    mocks.listAdminSpots.mockResolvedValue(
      ["draft", "published", "archived"].map((status) => ({
        id: status,
        title: `Spot ${status}`,
        slug: `spot-${status}`,
        city: null,
        difficulty: null,
        sportTypes: [],
        spotTypes: [],
        status,
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("renders all admin spots through the shared explorer", async () => {
    render(await AdminExplorerLayout({ children: await AdminPage() }));
    const sidebar = within(screen.getByRole("complementary"));
    expect(sidebar.getByRole("heading", { name: "All spots" })).toBeVisible();
    expect(sidebar.getByText("Spot draft")).toBeVisible();
    expect(sidebar.getByText("Spot published")).toBeVisible();
    expect(sidebar.getByText("Spot archived")).toBeVisible();
    expect(screen.getByRole("region", { name: "Map" })).toBeVisible();
    expect(mocks.requireAdmin).toHaveBeenCalledTimes(2);
    expect(mocks.listAdminSpots).toHaveBeenCalledOnce();
  });

  it("uses the purple error style for a failed spot list query", async () => {
    mocks.listAdminSpots.mockRejectedValueOnce(
      new Error("Database unavailable"),
    );
    render(await AdminExplorerLayout({ children: await AdminPage() }));

    const alert = within(screen.getByRole("complementary")).getByRole("alert");
    expect(alert).toHaveTextContent(
      "Spots could not be loaded. Check the database setup and try again.",
    );
    expect(alert).toHaveClass("text-error");
  });

  it("denies unlisted users before loading spots", async () => {
    mocks.requireAdmin.mockResolvedValue({
      ok: false,
      status: 403,
      error: { code: "FORBIDDEN", message: "Admin access required" },
    });
    render(await AdminExplorerLayout({ children: await AdminPage() }));
    expect(
      screen.getByRole("heading", { name: "Admin access required" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Map" }),
    ).not.toBeInTheDocument();
    expect(mocks.listAdminSpots).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
      "href",
      "/map",
    );
  });

  it("shows unavailable when admin configuration is missing", async () => {
    vi.stubEnv("ADMIN_USER_ID", undefined);
    render(await AdminExplorerLayout({ children: await AdminPage() }));
    expect(
      screen.getByRole("heading", { name: "Admin is temporarily unavailable" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Map" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
      "href",
      "/map",
    );
  });
});
