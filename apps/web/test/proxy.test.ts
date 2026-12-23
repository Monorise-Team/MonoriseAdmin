import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

vi.mock("server-only", () => ({}));

const getSession = vi.fn();
vi.mock("@/server/auth", () => ({ getAuth: () => ({ getSession }) }));

const visit = (path: string) => proxy(new NextRequest(`http://admin.localhost:3800${path}`));
const passed = (response: Response) => response.headers.get("x-middleware-next") === "1";

describe("ochrona stron", () => {
  beforeEach(() => {
    getSession.mockReset().mockResolvedValue(null);
  });

  it.each(["/", "/support-access", "/emergency-access?cursor=abc", "/settings", "/organizations/x"])(
    "bez sesji %s prowadzi do logowania i z powrotem",
    async (path) => {
      const response = await visit(path);
      expect(passed(response)).toBe(false);
      const target = new URL(response.headers.get("location")!);
      expect(target.pathname).toBe("/api/auth/sign-in");
      expect(target.searchParams.get("returnTo")).toBe(path);
    },
  );

  it("gdy sesji nie da się sprawdzić, nie wpuszcza", async () => {
    getSession.mockRejectedValue(new Error("awaria"));
    expect(passed(await visit("/"))).toBe(false);
  });

  it("z sesją wpuszcza i zapisuje odświeżone ciasteczko", async () => {
    getSession.mockResolvedValue({ setCookies: ["monorise-operator=nowe; Path=/; HttpOnly"] });
    const response = await visit("/");
    expect(passed(response)).toBe(true);
    expect(response.headers.getSetCookie().join()).toContain("monorise-operator=nowe");
  });

  it("strona po wylogowaniu działa bez sesji", async () => {
    expect(passed(await visit("/signed-out"))).toBe(true);
    expect(getSession).not.toHaveBeenCalled();
  });
});
