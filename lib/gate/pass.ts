import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "adelyn_pass";
const sign = (passcode: string) => createHmac("sha256", passcode).update("adelyn-signed-in").digest();

export const passToken = () => sign(process.env.APP_PASSCODE ?? "").toString("hex");
export const isPasscode = (given: string) =>
  !!process.env.APP_PASSCODE && timingSafeEqual(sign(given), sign(process.env.APP_PASSCODE));

/** "open" | "locked", or "unset" when a live site has no passcode and must stay shut. */
export async function gateState() {
  if (!process.env.APP_PASSCODE) return process.env.NODE_ENV === "production" ? "unset" : "open";
  return (await cookies()).get(COOKIE)?.value === passToken() ? "open" : "locked";
}
