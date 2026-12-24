import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { REQUIRED_SETTINGS } from "@/server/required-settings";

describe("kontrola stanu", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("na serwerze bez wymaganego ustawienia zwraca 503, a nazwę podaje tylko w logach", async () => {
    vi.stubEnv("NODE_ENV", "production");
    for (const name of REQUIRED_SETTINGS) vi.stubEnv(name, "ustawione");
    expect(GET().status).toBe(200);

    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("CORE_AUTH_URL", "");
    const response = GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ status: "error" });
    expect(log).toHaveBeenCalledWith("Brakuje ustawień serwera: CORE_AUTH_URL");
  });

  it("lokalnie niczego nie wymaga", () => {
    vi.stubEnv("NODE_ENV", "development");
    for (const name of REQUIRED_SETTINGS) vi.stubEnv(name, "");
    expect(GET().status).toBe(200);
  });
});
