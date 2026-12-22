import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SpotsMap } from "@/components/map/SpotsMap";
import { AdminSpotsRefreshContext } from "@/contexts/admin-spots";
import { spotCreateSchema } from "@/features/spots/spot.schemas";
import AdminExplorerLayout from "../layout";
import AdminPage from "../page";
import EditSpotPage from "./[id]/edit/page";
import NewSpotPage from "./new/page";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getSpot: vi.fn(),
  fetch: vi.fn<typeof fetch>(),
  replace: vi.fn(),
  refresh: vi.fn(),
  pathname: vi.fn(() => "/admin/"),
}));

vi.mock("next/navigation", () => ({
  usePathname: mocks.pathname,
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
  notFound: () => {
    throw new Error("Not found");
  },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/components/map/SpotsMap", async () => {
  const { SpotsMap } = await import("@/mocks/spots-map");
  return { SpotsMap: vi.fn(SpotsMap) };
});
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }));
vi.mock("@/features/spots/server/spot.service", () => ({
  getAdminSpotById: mocks.getSpot,
}));
vi.mock("@/components/admin/admin-access-message", () => ({
  AdminAccessMessage: () => <h1>Admin access required</h1>,
}));
vi.mock("@/components/auth/account-button", () => ({
  AccountButton: () => <button type="button">Account</button>,
}));

const id = "62afdb30-96c8-4efb-8766-60ee0864f0ea";
const editPage = () => EditSpotPage({ params: Promise.resolve({ id }) });
const picker = () => vi.mocked(SpotsMap).mock.lastCall?.[0].locationPicker;

describe("admin spot form pages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("ADMIN_USER_ID", "user_admin");
    vi.stubGlobal("fetch", mocks.fetch);
    mocks.auth.mockResolvedValue({ userId: "user_admin" });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("renders the list and both wizards in the same sidebar frame", async () => {
    const spot = {
      id,
      ...spotCreateSchema.parse({
        title: "Original plaza",
        slug: "original-plaza",
        latitude: 50.45,
        longitude: 30.52,
      }),
    };
    mocks.fetch.mockResolvedValueOnce(Response.json({ data: [spot] }));
    mocks.getSpot.mockResolvedValue(spot);

    const { rerender } = render(
      await AdminExplorerLayout({ children: await AdminPage() }),
    );
    const sidebar = screen.getByRole("complementary");
    const header = within(sidebar).getByRole("heading", { name: "All spots" });
    const map = screen.getByRole("region", { name: "Map" });
    const account = screen.getByRole("button", { name: "Account" });
    expect(await within(sidebar).findByText("Original plaza")).toBeVisible();
    expect(picker()).toBeNull();

    mocks.pathname.mockReturnValue("/admin/spots/new/");
    rerender(await AdminExplorerLayout({ children: await NewSpotPage() }));
    expect(picker()?.value).toEqual({ latitude: null, longitude: null });
    expect(
      screen.getByRole("button", { name: "Form", pressed: true }),
    ).toBeVisible();
    expect(
      within(sidebar).getByRole("heading", { name: "Add spot" }),
    ).toBeVisible();
    expect(
      within(sidebar).queryByText("Original plaza"),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Map" }));
    mocks.pathname.mockReturnValue(`/admin/spots/${id}/edit/`);
    rerender(await AdminExplorerLayout({ children: await editPage() }));
    expect(picker()?.value).toEqual({ latitude: 50.45, longitude: 30.52 });
    expect(
      screen.getByRole("button", { name: "Form", pressed: true }),
    ).toBeVisible();
    expect(
      within(sidebar).getByRole("heading", { name: "Edit spot" }),
    ).toBeVisible();
    expect(within(sidebar).getByRole("textbox", { name: "Name" })).toHaveValue(
      "Original plaza",
    );
    expect(within(sidebar).getByRole("heading", { name: "All spots" })).toBe(
      header,
    );
    expect(screen.getByRole("region", { name: "Map" })).toBe(map);
    expect(screen.getByRole("button", { name: "Account" })).toBe(account);
    expect(screen.getAllByRole("main")).toHaveLength(1);

    mocks.pathname.mockReturnValue("/admin/");
    rerender(await AdminExplorerLayout({ children: await AdminPage() }));
    expect(picker()).toBeNull();
    expect(
      screen.getByRole("button", { name: "List", pressed: true }),
    ).toBeVisible();
  });

  it("shares coordinates only on the details step without reloading the map", async () => {
    const user = userEvent.setup();
    mocks.pathname.mockReturnValue("/admin/spots/new/");
    mocks.fetch.mockResolvedValueOnce(Response.json({ data: [] }));
    const { rerender } = render(
      await AdminExplorerLayout({ children: await NewSpotPage() }),
    );
    const map = screen.getByRole("region", { name: "Map" });
    const latitude = screen.getByRole("textbox", { name: "Latitude" });
    const longitude = screen.getByRole("textbox", { name: "Longitude" });
    await user.type(
      screen.getByRole("textbox", { name: "Name" }),
      "River plaza",
    );
    await user.type(latitude, "0");
    await user.type(longitude, "181");
    expect(picker()?.value).toEqual({ latitude: 0, longitude: null });
    expect(longitude).toHaveValue("181");
    await user.clear(longitude);
    await user.paste("30.52123456");
    expect(picker()?.value).toEqual({ latitude: 0, longitude: 30.52123456 });

    await user.click(screen.getByRole("button", { name: "Map" }));
    await act(async () => picker()!.onChange({ latitude: 91, longitude: 0 }));
    expect(picker()?.value).toEqual({ latitude: 0, longitude: 30.52123456 });
    await act(async () =>
      picker()!.onChange({ latitude: -50.4567894, longitude: 0 }),
    );
    await user.click(screen.getByRole("button", { name: "Form" }));
    expect(latitude).toHaveValue("-50.456789");
    expect(longitude).toHaveValue("0.000000");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue(
      "River plaza",
    );

    const previous = picker()!;
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(picker()).toBeNull();
    await act(async () => previous.onChange({ latitude: 10, longitude: 20 }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(picker()?.value).toEqual({ latitude: -50.456789, longitude: 0 });
    expect(screen.getByRole("region", { name: "Map" })).toBe(map);
    expect(mocks.fetch).toHaveBeenCalledOnce();

    mocks.fetch
      .mockResolvedValueOnce(Response.json({ data: { id } }, { status: 201 }))
      .mockResolvedValueOnce(Response.json({ data: [] }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Create spot" }));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledOnce());
    const [, request] = mocks.fetch.mock.calls[1];
    expect(request?.method).toBe("POST");
    const saved = spotCreateSchema.parse(JSON.parse(String(request?.body)));
    expect(saved).toMatchObject({
      latitude: -50.456789,
      longitude: 0,
    });

    mocks.getSpot.mockResolvedValue({ ...saved, id });
    mocks.pathname.mockReturnValue(`/admin/spots/${id}/edit/`);
    rerender(await AdminExplorerLayout({ children: await editPage() }));
    expect(picker()?.value).toEqual({ latitude: -50.456789, longitude: 0 });
    expect(screen.getByRole("textbox", { name: "Latitude" })).toHaveValue(
      "-50.456789",
    );
    expect(screen.getByRole("textbox", { name: "Longitude" })).toHaveValue(
      "0.000000",
    );
    expect(screen.getByRole("region", { name: "Map" })).toBe(map);
  });

  it("opens a new spot on the form and keeps unsaved input across map switches", async () => {
    const user = userEvent.setup();
    mocks.pathname.mockReturnValue("/admin/spots/new/");
    mocks.fetch.mockResolvedValueOnce(Response.json({ data: [] }));
    render(await AdminExplorerLayout({ children: await NewSpotPage() }));

    const form = screen.getByRole("button", { name: "Form", pressed: true });
    const name = screen.getByRole("textbox", { name: "Name" });
    await user.type(name, "River plaza");
    await user.click(screen.getByRole("button", { name: "Map" }));
    expect(form).toHaveAttribute("aria-pressed", "false");
    await user.click(form);
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue(
      "River plaza",
    );
    expect(mocks.fetch).toHaveBeenCalledOnce();
  });

  it("redirects signed-out visitors before opening either form", async () => {
    mocks.auth.mockResolvedValue({
      userId: null,
      redirectToSignIn: () => {
        throw new Error("Redirect to Clerk sign-in");
      },
    });

    await expect(NewSpotPage()).rejects.toThrow("Redirect to Clerk sign-in");
    await expect(editPage()).rejects.toThrow("Redirect to Clerk sign-in");
    expect(mocks.getSpot).not.toHaveBeenCalled();
  });

  it("denies non-admins before rendering the form or loading a spot", async () => {
    mocks.auth.mockResolvedValue({ userId: "user_other" });
    const create = render(await NewSpotPage());
    expect(
      screen.getByRole("heading", { name: "Admin access required" }),
    ).toBeVisible();
    create.unmount();

    render(await editPage());
    expect(
      screen.getByRole("heading", { name: "Admin access required" }),
    ).toBeVisible();
    expect(mocks.getSpot).not.toHaveBeenCalled();
  });

  it("returns not found for a missing spot", async () => {
    mocks.getSpot.mockResolvedValue(null);

    await expect(editPage()).rejects.toThrow("Not found");
    expect(mocks.getSpot).toHaveBeenCalledWith(id);
  });

  it("prefills the development create wizard and lets admins reach the photo step", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const user = userEvent.setup();
    render(await NewSpotPage());

    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Berest");
    expect(screen.getByRole("textbox", { name: "Slug" })).toHaveValue("berest");
    expect(screen.getByRole("textbox", { name: /^Sport types/ })).toHaveValue(
      "skate",
    );
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveTextContent(
      "draft",
    );
    expect(screen.getByRole("textbox", { name: /^Spot types/ })).toHaveValue(
      "skatepark",
    );
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 2/3")).toBeVisible();
    expect(
      within(screen.getByRole("group", { name: "Difficulty" })).getByRole(
        "radio",
        { name: "2" },
      ),
    ).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 3/3")).toBeVisible();
    expect(screen.getByLabelText("Choose photos")).toBeInTheDocument();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it("creates a blank draft through the wizard and opens its edit page", async () => {
    const user = userEvent.setup();
    const save = Promise.withResolvers<Response>();
    const refreshSpots = vi.fn();
    mocks.fetch.mockReturnValueOnce(save.promise);
    render(
      <AdminSpotsRefreshContext value={refreshSpots}>
        {await NewSpotPage()}
      </AdminSpotsRefreshContext>,
    );

    const title = screen.getByRole("textbox", { name: "Name" });
    expect(title).toHaveValue("");
    await user.click(title);
    await user.paste("Café Corner");
    const slug = screen.getByRole("textbox", { name: "Slug" });
    expect(slug).toHaveValue("cafe-corner");
    await user.clear(slug);
    await user.paste("North_Corner");
    await user.type(title, " Updated");
    expect(slug).toHaveValue("North_Corner");
    await user.click(screen.getByRole("textbox", { name: "Description" }));
    await user.paste("  A low concrete ledge.  ");
    await user.click(screen.getByRole("textbox", { name: /^Sport types/ }));
    await user.paste("skate, bmx, skate");
    await user.click(screen.getByRole("textbox", { name: /^Spot types/ }));
    await user.paste("ledge, rail,  ledge, ");
    const latitude = screen.getByRole("textbox", { name: "Latitude" });
    await user.type(latitude, "90.1");
    await user.type(
      screen.getByRole("textbox", { name: "Longitude" }),
      "30.52",
    );
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(latitude).toHaveAttribute("aria-invalid", "true");
    expect(mocks.fetch).not.toHaveBeenCalled();

    await user.clear(latitude);
    await user.paste("50.45012345");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 3/3")).toBeVisible();
    expect(screen.getByLabelText("Choose photos")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Create spot" }));
    const saving = await screen.findByRole("button", { name: "Saving…" });
    expect(saving).toBeDisabled();
    fireEvent.submit(saving.closest("form")!);
    expect(mocks.fetch).toHaveBeenCalledOnce();
    expect(refreshSpots).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();

    const [url, options] = mocks.fetch.mock.calls[0];
    expect(url).toBe("/api/admin/spots/");
    expect(options?.method).toBe("POST");
    const body = JSON.parse(String(options?.body));
    expect(body).toMatchObject({
      title: "Café Corner Updated",
      slug: "north-corner",
      description: "A low concrete ledge.",
      sportTypes: ["skate", "bmx"],
      spotTypes: ["ledge", "rail"],
      status: "draft",
      latitude: 50.45012345,
      city: null,
    });
    expect(body).not.toHaveProperty("photos");
    expect(body).not.toHaveProperty("spotTypesText");
    expect(body).not.toHaveProperty("sportTypesText");

    save.resolve(Response.json({ data: { id } }, { status: 201 }));
    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith(`/admin/spots/${id}/edit`);
    });
    expect(refreshSpots).toHaveBeenCalledOnce();
    expect(mocks.fetch).toHaveBeenCalledOnce();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("blocks unsupported types and requires the four ratings when publishing", async () => {
    const user = userEvent.setup();
    render(await NewSpotPage());

    await user.type(
      screen.getByRole("textbox", { name: "Name" }),
      "North Plaza",
    );
    await user.type(screen.getByRole("textbox", { name: "Latitude" }), "0");
    await user.type(screen.getByRole("textbox", { name: "Longitude" }), "0");
    const spotTypes = screen.getByRole("textbox", { name: /^Spot types/ });
    await user.type(spotTypes, "unknown");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(spotTypes).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/^Use supported spot types/)).toBeVisible();

    await user.clear(spotTypes);
    const status = screen.getByRole("combobox", { name: "Status" });
    status.focus();
    await user.keyboard("{ArrowDown}{Home}{ArrowDown}{Enter}");
    expect(status).toHaveTextContent("published");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    for (const label of ["Difficulty", "Access", "Run-up", "Landing"]) {
      expect(screen.getByRole("group", { name: label })).toHaveAttribute(
        "aria-invalid",
        "true",
      );
    }
    expect(screen.queryByLabelText("Choose photos")).not.toBeInTheDocument();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it("preserves input on a failed edit and reloads the saved metadata after a retry", async () => {
    const user = userEvent.setup();
    const spot = {
      id,
      ...spotCreateSchema.parse({
        title: "Original plaza",
        slug: "original-plaza",
        description: "Existing description",
        latitude: 50.45,
        longitude: 30.52,
        sportTypes: ["skate"],
        spotTypes: ["ledge", "rail"],
      }),
    };
    mocks.getSpot.mockResolvedValue(spot);
    mocks.fetch.mockResolvedValueOnce(
      Response.json(
        { error: { message: "Temporary database error" } },
        { status: 500 },
      ),
    );
    mocks.fetch.mockImplementationOnce(async (_url, options) => {
      const input = spotCreateSchema.parse(JSON.parse(String(options?.body)));
      const saved = { id, ...input };
      mocks.getSpot.mockResolvedValue(saved);
      return Response.json({ data: saved });
    });

    const refreshSpots = vi.fn();
    const page = render(
      <AdminSpotsRefreshContext value={refreshSpots}>
        {await editPage()}
      </AdminSpotsRefreshContext>,
    );
    const title = screen.getByRole("textbox", { name: "Name" });
    expect(title).toHaveValue("Original plaza");
    expect(screen.getByRole("textbox", { name: /^Sport types/ })).toHaveValue(
      "skate",
    );
    expect(screen.getByRole("textbox", { name: /^Spot types/ })).toHaveValue(
      "ledge, rail",
    );
    const description = screen.getByRole("textbox", { name: "Description" });
    expect(description).toHaveValue("Existing description");
    await user.clear(description);
    await user.clear(title);
    await user.type(title, "Updated plaza");
    expect(screen.getByRole("textbox", { name: "Slug" })).toHaveValue(
      "original-plaza",
    );
    const status = screen.getByRole("combobox", { name: "Status" });
    status.focus();
    await user.keyboard("{ArrowDown}{End}{Enter}");
    expect(status).toHaveTextContent("archived");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.upload(
      screen.getByLabelText("Choose photos"),
      new File(["photo"], "plaza.png", { type: "image/png" }),
    );
    expect(await screen.findByAltText("Spot photo 1")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The spot could not be saved. Please try again later.",
    );
    expect(refreshSpots).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(screen.getByAltText("Spot photo 1")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Saved");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(refreshSpots).toHaveBeenCalledOnce();
    expect(screen.getByAltText("Spot photo 1")).toBeVisible();
    const [url, options] = mocks.fetch.mock.calls[1];
    expect(url).toBe(`/api/admin/spots/${id}/`);
    expect(options?.method).toBe("PATCH");
    const body = JSON.parse(String(options?.body));
    expect(body).toMatchObject({
      title: "Updated plaza",
      slug: "original-plaza",
      description: null,
      status: "archived",
      spotTypes: ["ledge", "rail"],
    });
    expect(body).not.toHaveProperty("photos");
    expect(mocks.refresh).toHaveBeenCalledOnce();
    expect(mocks.replace).not.toHaveBeenCalled();

    page.unmount();
    render(await editPage());
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue(
      "Updated plaza",
    );
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveTextContent(
      "archived",
    );
  });
});
