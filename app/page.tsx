import { Gate } from "@/components/gate/Gate";
import { AppShell } from "@/components/shell/AppShell";
import { gateState } from "@/lib/gate/pass";

export const dynamic = "force-dynamic";

export default async function Page() {
  const gate = await gateState();
  return gate === "open" ? <AppShell hasPasscode={!!process.env.APP_PASSCODE} hasServerKey={!!process.env.GEMINI_API_KEY} /> : <Gate ready={gate === "locked"} />;
}
