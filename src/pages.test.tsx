// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
vi.mock("./supabase", () => { const q: any = { select: () => q, eq: () => q, order: () => q, limit: () => Promise.resolve({ data: [] }) }; return { sb: { from: () => q, auth: { getSession: () => Promise.resolve({ data: { session: null } }) } } }; });
import { Page, PAGES } from "./pages";
import { Landing } from "./landing";
import { calendar } from "./ics";
afterEach(cleanup);

test.each(Object.keys(PAGES))("page %s renders", id => { const r = render(<Page id={id} />); expect(r.container.querySelector("h1")?.textContent).toBeTruthy(); });
test("language switch", () => { render(<Page id="health" />); fireEvent.click(screen.getByText("मराठी")); expect(screen.getByText("आरोग्य विमा क्लेम")).toBeTruthy(); fireEvent.click(screen.getByText("English")); });
test("help search", () => { render(<Page id="help" />); fireEvent.change(screen.getByRole("searchbox"), { target: { value: "password" } }); expect(screen.getByText("I forgot my password.")).toBeTruthy(); });
test("letter and landing", () => { const start = vi.fn(); const r = render(<Landing start={start} />); fireEvent.change(screen.getByLabelText("Insurance company"), { target: { value: "Acme" } }); expect(r.container.querySelector("pre")!.textContent).toContain("Acme"); fireEvent.click(screen.getByText("Log in")); expect(start).toHaveBeenCalledWith("login"); });
test("calendar file", () => { const t = calendar("Renew, now", "2027-12-31"); expect(t).toContain("DTSTART;VALUE=DATE:20271231"); expect(t).toContain("DTEND;VALUE=DATE:20280101"); expect(t).toContain("Renew\\, now"); });
