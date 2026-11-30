// Face ID en la web (o Touch ID / Windows Hello): WebAuthn con el autenticador del propio dispositivo.
// Igual que el PIN, es un candado local de la interfaz: basta con que el sistema confirme que ha verificado
// a la persona (userVerification «required» y la marca UV de la respuesta). No se envía nada al servidor
// ni sustituye a la sesión. Solo se ofrece si hay PIN, como en iOS.
import { FACEID_KEY } from "./pin";

const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));

function stored(): string | null {
  try {
    return localStorage.getItem(FACEID_KEY);
  } catch {
    return null;
  }
}

/** Nombre del método según el dispositivo: Face ID en iPhone e iPad, Touch ID en Mac. */
export function biometricLabel(): string {
  const ua = navigator.userAgent;
  const ipad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad/.test(ua) || ipad) return "Face ID";
  if (/Macintosh/.test(ua)) return "Touch ID";
  return "Huella o cara";
}

export async function biometricsAvailable(): Promise<boolean> {
  try {
    if (window.isSecureContext !== true || typeof PublicKeyCredential === "undefined") return false;
    return (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) === true;
  } catch {
    return false;
  }
}

export const faceIdEnabled = (): boolean => stored() !== null;

/** Pide Face ID una vez para crear la credencial del dispositivo. Devuelve si quedó activado. */
export async function enableFaceId(account: string): Promise<boolean> {
  try {
    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge: random(32),
        rp: { name: "Balance" },
        user: { id: random(16), name: account || "Balance", displayName: account || "Balance" },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
          residentKey: "discouraged",
        },
        attestation: "none",
        timeout: 60_000,
      },
    })) as PublicKeyCredential | null;
    if (!cred) return false;
    localStorage.setItem(FACEID_KEY, b64(cred.rawId));
    return true;
  } catch {
    return false;
  }
}

/** Pide Face ID para desbloquear. Devuelve true solo si el sistema verificó a la persona. */
export async function verifyFaceId(): Promise<boolean> {
  const id = stored();
  if (!id) return false;
  try {
    const a = (await navigator.credentials.get({
      publicKey: {
        challenge: random(32),
        allowCredentials: [{ type: "public-key", id: unb64(id), transports: ["internal"] }],
        userVerification: "required",
        timeout: 60_000,
      },
    })) as PublicKeyCredential | null;
    if (!a) return false;
    const data = new Uint8Array((a.response as AuthenticatorAssertionResponse).authenticatorData);
    return ((data[32] ?? 0) & 0x04) !== 0; // marca UV: el usuario fue verificado
  } catch {
    return false;
  }
}

export function disableFaceId(): void {
  const id = stored();
  try {
    localStorage.removeItem(FACEID_KEY);
  } catch {
    /* nada */
  }
  // Donde el navegador lo admite, avisa al gestor de claves para que borre la credencial que ya no se usa.
  const pk =
    typeof PublicKeyCredential !== "undefined"
      ? (PublicKeyCredential as unknown as {
          signalUnknownCredential?: (o: { rpId: string; credentialId: string }) => Promise<void>;
        })
      : null;
  if (id && pk?.signalUnknownCredential) {
    const credentialId = id.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    void pk.signalUnknownCredential({ rpId: location.hostname, credentialId }).catch(() => {});
  }
}
