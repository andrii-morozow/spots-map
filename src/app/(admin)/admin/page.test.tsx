import type { ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminPage from "./page";
import AdminExplorerLayout from "./layout";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  redirectToSignIn: vi.fn(() => {
    throw new Error("Redirect to Clerk sign-in");
  }),
  listAdminSpots: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }));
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
    mocks.auth.mockResolvedValue({
      userId: "user_admin",
      redirectToSignIn: mocks.redirectToSignIn,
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
    expect(mocks.redirectToSignIn).not.toHaveBeenCalled();
    expect(mocks.listAdminSpots).toHaveBeenCalledOnce();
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
    expect(mocks.listAdminSpots).not.toHaveBeenCalled();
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
    expect(mocks.listAdminSpots).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
      "href",
      "/map",
    );
  });

  it("shows unavailable when admin configuration is missing", async () => {
    vi.stubEnv("ADMIN_USER_ID", undefined);
    render(await AdminExplorerLayout({ children: await AdminPage() }));
    expect(mocks.auth).not.toHaveBeenCalled();
    expect(mocks.listAdminSpots).not.toHaveBeenCalled();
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
