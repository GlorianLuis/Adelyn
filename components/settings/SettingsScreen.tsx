"use client";
import { useState } from "react";
import { count, setProfile, setSetting, type FontSize, type State } from "@/lib/decks/store";
import { useSyncStatus, type SyncStatus } from "@/lib/sync/client";
import { useKey } from "@/lib/settings/key";
import { KeyDialog } from "./KeyDialog";
import { BackupDialog } from "./BackupDialog";
import { Dialog } from "../shared/Dialog";
import { Icon, type IconName } from "../shared/icons";
import { Select } from "../shared/Select";
import "./styles/settings.css";

type Row = { icon: IconName; label: string; note?: string };
type Key = "sounds" | "music" | "haptics" | "dark" | "quiet" | "reminders";
const goals = [5, 10, 20].map((n) => ({ value: String(n), label: `${n} questions` }));
const fonts: [FontSize, string][] = [["default", "Default"], ["large", "Large"], ["larger", "Larger"]];

function Switch({ icon, label, note, on, onChange }: Row & { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="setting"><Icon name={icon} />
      <span>{label}{note && <small>{note}</small>}</span>
      <input type="checkbox" role="switch" className="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
function Opens({ icon, label, note, onClick }: Row & { onClick: () => void }) {
  return <button className="setting" onClick={onClick}><Icon name={icon} /><span>{label}{note && <small>{note}</small>}</span><Icon name="next" /></button>;
}

const savedWhere: Record<SyncStatus, string> = {
  checking: "Checking your other devices.",
  synced: "Saved online and shared with every device you sign in on.",
  off: "Saved in this browser only. Clearing its data removes them.",
  waiting: "Saved here. They’ll sync when the connection is back.",
  "signed-out": "Saved here. Sign in again to sync them.",
};

type Props = { state: State; hasPasscode: boolean; hasServerKey: boolean; onMessage: (message: string) => void };
export function SettingsScreen({ state, hasPasscode, hasServerKey, onMessage }: Props) {
  const { settings, profile } = state;
  const sync = useSyncStatus(), key = useKey();
  const [open, setOpen] = useState<"font" | "account" | "backup" | "key" | "out">();
  const close = () => setOpen(undefined);
  const toggle = (key: Key, icon: IconName, label: string, note?: string) =>
    <Switch icon={icon} label={label} note={note} on={settings[key]} onChange={(on) => setSetting({ [key]: on })} />;

  async function signOut() {
    try {
      if ((await fetch("/api/session", { method: "DELETE" })).ok) return location.reload();
    } catch { /* Falls through to the message. */ }
    close();
    onMessage("You couldn’t be signed out. Check your internet and try again.");
  }

  return <>
    <h1>Settings</h1>
    <div className="settings glass">
      {toggle("sounds", "sound", "Sounds")}
      {toggle("music", "music", "Music")}
      {toggle("haptics", "haptics", "Haptics", "Works on Android phones")}
      {toggle("dark", "moon", "Dark mode")}
      {toggle("quiet", "quiet", "Do not disturb", "Mutes sounds, music, haptics and the bell")}
      <Switch icon="mail" label="Email reminders" note="Not available yet" on={false} onChange={() => onMessage("Email reminders aren’t available yet.")} />
      {toggle("reminders", "bell", "Card reminder notifications", "Shown under the bell")}
      <Switch icon="public" label="Decks are public" note="Not available yet" on={false} onChange={() => onMessage("Sharing isn’t available yet. Your decks are private.")} />
      <Opens icon="font" label="Font size" note={fonts.find(([id]) => id === settings.font)?.[1]} onClick={() => setOpen("font")} />
      <Opens icon="info" label="Account information" onClick={() => setOpen("account")} />
      <Opens icon="key" label="Gemini key" note={key ? "Saved on this device" : hasServerKey ? "Already set up" : "Not added yet"} onClick={() => setOpen("key")} />
      <Opens icon="backup" label="Backup" note="Download or restore your decks" onClick={() => setOpen("backup")} />
      <Opens icon="out" label="Sign out" onClick={() => hasPasscode ? setOpen("out") : onMessage("There’s no passcode set here, so there’s nothing to sign out of.")} />
    </div>

    {open === "font" && (
      <Dialog title="Font size" kind="sheet" onClose={close}>
        <fieldset className="fonts">{fonts.map(([id, label]) => (
          <label key={id}><input type="radio" name="font" checked={settings.font === id} onChange={() => setSetting({ font: id })} />{label}</label>
        ))}</fieldset>
        <div className="dialog-actions"><button className="primary" onClick={close}>Done</button></div>
      </Dialog>
    )}
    {open === "account" && (
      <Dialog title="Account information" kind="sheet" onClose={close}>
        <label className="field" htmlFor="name">Name</label>
        <input id="name" type="text" maxLength={24} defaultValue={profile.name} onChange={(e) => setProfile({ name: e.target.value.trim() || "Adelyn" })} />
        <Select label="Daily goal" options={goals} value={String(profile.goal)} onChange={(goal) => setProfile({ goal: Number(goal) })} />
        <p className="muted small">{count(state.decks.length, "deck")}. {savedWhere[sync]}</p>
        <div className="dialog-actions"><button className="primary" onClick={close}>Done</button></div>
      </Dialog>
    )}
    {open === "key" && <KeyDialog onClose={close} onSaved={() => { close(); onMessage("Your Gemini key works and is saved."); }} />}
    {open === "backup" && <BackupDialog state={state} onClose={close} />}
    {open === "out" && (
      <Dialog title="Sign out?" onClose={close}>
        <p className="muted">Your decks stay saved in this browser.</p>
        <div className="dialog-actions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" onClick={signOut}>Sign Out</button></div>
      </Dialog>
    )}
  </>;
}
