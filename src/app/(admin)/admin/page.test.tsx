import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminPage from "./page";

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
vi.mock("@/components/spots/SpotsExplorer", () => ({
  SpotsExplorer: ({ sidebar }: { sidebar: ReactNode }) => (
    <div data-testid="explorer">{sidebar}</div>
  ),
}));
vi.mock("@/components/spots/AdminSpotsSidebar", () => ({
  AdminSpotsSidebar: ({
    spots,
    state,
  }: {
    spots: { title: string; status: string }[];
    state?: string;
  }) => (
    <div data-testid="admin-sidebar" data-state={state ?? "ready"}>
      {spots.map((spot) => (
        <p key={spot.title}>
          {spot.title} {spot.status}
        </p>
      ))}
    </div>
  ),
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
    mocks.listAdminSpots.mockResolvedValue([
      { id: "1", title: "Draft spot", status: "draft" },
      { id: "2", title: "Published spot", status: "published" },
      { id: "3", title: "Archived spot", status: "archived" },
    ]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("renders all admin spots through the shared explorer", async () => {
    render(await AdminPage());
    expect(screen.getByTestId("admin-sidebar")).toHaveAttribute(
      "data-state",
      "ready",
    );
    expect(screen.getByText("Draft spot draft")).toBeInTheDocument();
    expect(screen.getByText("Published spot published")).toBeInTheDocument();
    expect(screen.getByText("Archived spot archived")).toBeInTheDocument();
    expect(mocks.requireAdmin).toHaveBeenCalledOnce();
    expect(mocks.listAdminSpots).toHaveBeenCalledOnce();
  });

  it("denies unlisted users before loading spots", async () => {
    mocks.requireAdmin.mockResolvedValue({
      ok: false,
      status: 403,
      error: { code: "FORBIDDEN", message: "Admin access required" },
    });
    render(await AdminPage());
    expect(
      screen.getByRole("heading", { name: "Admin access required" }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("explorer")).not.toBeInTheDocument();
    expect(mocks.listAdminSpots).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
      "href",
      "/map",
    );
  });

  it("shows unavailable when admin configuration is missing", async () => {
    vi.stubEnv("ADMIN_USER_ID", undefined);
    render(await AdminPage());
    expect(
      screen.getByRole("heading", { name: "Admin is temporarily unavailable" }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("explorer")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
      "href",
      "/map",
    );
  });
});
