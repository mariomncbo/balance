import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { biometricsAvailable, disableFaceId, enableFaceId, faceIdEnabled, verifyFaceId } from "./biometrics";
import { clearPin, FACEID_KEY, setPin } from "./pin";

const authData = (flags: number) => {
  const d = new Uint8Array(37);
  d[32] = flags;
  return d.buffer;
};

function mockCredentials(getFlags: number) {
  const create = vi.fn().mockResolvedValue({ rawId: new Uint8Array([1, 2, 3]).buffer });
  const get = vi.fn().mockResolvedValue({ response: { authenticatorData: authData(getFlags) } });
  vi.stubGlobal("navigator", { ...navigator, credentials: { create, get } });
  return { create, get };
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("Face ID en la web", () => {
  it("no está disponible sin WebAuthn", async () => {
    expect(await biometricsAvailable()).toBe(false);
  });

  it("activa, desbloquea solo si el sistema verificó a la persona y se desactiva", async () => {
    const { create } = mockCredentials(0x05);
    expect(await enableFaceId("lucia")).toBe(true);
    expect(create.mock.calls[0]?.[0].publicKey.authenticatorSelection).toMatchObject({
      authenticatorAttachment: "platform",
      userVerification: "required",
    });
    expect(faceIdEnabled()).toBe(true);
    expect(await verifyFaceId()).toBe(true);
    disableFaceId();
    expect(faceIdEnabled()).toBe(false);
    expect(await verifyFaceId()).toBe(false);
  });

  it("rechaza una respuesta sin la marca de verificación", async () => {
    mockCredentials(0x01);
    await enableFaceId("lucia");
    expect(await verifyFaceId()).toBe(false);
  });

  it("si se cancela, no queda activado", async () => {
    vi.stubGlobal("navigator", {
      ...navigator,
      credentials: { create: vi.fn().mockRejectedValue(new Error("NotAllowedError")) },
    });
    expect(await enableFaceId("lucia")).toBe(false);
    expect(faceIdEnabled()).toBe(false);
  });

  it("quitar el PIN quita también Face ID", async () => {
    await setPin("4821", 1000);
    localStorage.setItem(FACEID_KEY, "AQID");
    clearPin();
    expect(faceIdEnabled()).toBe(false);
  });
});
