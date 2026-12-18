import { Dialog } from "../shared/Dialog";

export function SignOutDialog({ onClose, onMessage }: { onClose: () => void; onMessage: (message: string) => void }) {
  async function signOut() {
    try {
      if ((await fetch("/api/session", { method: "DELETE" })).ok) return location.reload();
    } catch { /* Falls through to the message. */ }
    onClose();
    onMessage("You couldn’t be signed out. Check your internet and try again.");
  }
  return (
    <Dialog title="Sign out?" onClose={onClose}>
      <p className="muted">Your decks stay saved in this browser.</p>
      <div className="dialog-actions"><button className="secondary" onClick={onClose}>Cancel</button><button className="primary" onClick={signOut}>Sign Out</button></div>
    </Dialog>
  );
}
