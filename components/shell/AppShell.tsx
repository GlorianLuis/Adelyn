"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { streakLength, studyNext, useStore } from "@/lib/decks/store";
import { playMusic } from "@/lib/settings/feedback";
import { startSync, useSyncStatus } from "@/lib/sync/client";
import { AddLesson } from "../decks/AddLesson";
import { DeckDetail } from "../decks/DeckDetail";
import { DeckList } from "../decks/DeckList";
import { SettingsScreen } from "../settings/SettingsScreen";
import { Buddy, Icon, type IconName } from "../shared/icons";
import { StreakDialog } from "../streak/StreakDialog";
import { StreakPanel } from "../streak/StreakPanel";
import { Quiz } from "../study/Quiz";
import { Results } from "../study/Results";
import { Notifications } from "./Notifications";
import "./styles/shell.css";

const onHash = (run: () => void) => { addEventListener("hashchange", run); return () => removeEventListener("hashchange", run); };

export function AppShell({ hasPasscode, hasServerKey }: { hasPasscode: boolean; hasServerKey: boolean }) {
  const state = useStore();
  const sync = useSyncStatus();
  const hash = useSyncExternalStore(onHash, () => location.hash, () => "");
  const [, screen = "", id = "", mode = ""] = hash.split("/");
  const [streakOpen, setStreakOpen] = useState(false);
  const [message, setMessage] = useState("");
  const { dark, font, music, quiet } = state?.settings ?? {};

  useEffect(() => {
    if (!font) return;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.dataset.font = font;
  }, [dark, font]);
  useEffect(() => startSync(), []);
  useEffect(() => { scrollTo(0, 0); }, [hash]);
  useEffect(() => {
    if (!music || quiet) return;
    const start = () => playMusic(true);
    if (navigator.userActivation?.hasBeenActive) start();
    else addEventListener("pointerdown", start, { once: true });
    return () => { removeEventListener("pointerdown", start); playMusic(false); };
  }, [music, quiet]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  if (!state) return null;

  const deck = state.decks.find((d) => d.id === id);
  const next = studyNext(state);
  const study = next ? `#/study/${next.id}` : "#/add";
  const links: { href: string; icon: IconName; label: string; short: string; on: boolean }[] = [
    { href: "#/", icon: "decks", label: "My Decks", short: "Decks", on: !["settings", "add"].includes(screen) },
    { href: study, icon: "study", label: "Study", short: "Study", on: false },
    { href: "#/add", icon: "add", label: "Add Lesson", short: "Add", on: screen === "add" },
  ];
  const logo = <a href="#/" className="logo"><Buddy mood="adelyn" size={44} />Adelyn</a>;
  const streak = streakLength(state);

  return (
    <div className="shell">
      <aside className="side glass">
        {logo}
        <nav aria-label="Main">
          <a href="#/" className="nav" aria-current={links[0].on ? "page" : undefined}><Icon name="decks" size={26} />My Decks</a>
        </nav>
        <a className="primary" href={study}>Study</a>
        <a className="secondary" href="#/add">Add Lesson</a>
        {state.decks.length > 0 && <>
          <h2>My Decks</h2>
          <ul>{state.decks.map((d) => <li key={d.id}><a href={`#/deck/${d.id}`}><i style={{ background: d.color }} /><span>{d.name}</span></a></li>)}</ul>
        </>}
      </aside>

      <div className={`stage ${["study", "results", "settings", "add"].includes(screen) ? "focused" : ""}`}>
        <header className="top">
          {logo}
          <button className="chip glass" aria-haspopup="dialog" aria-label={`${streak}-day streak`} onClick={() => setStreakOpen(true)}><span className={state.streakDays.includes(state.today) ? "lit" : ""}><Icon name="flame" /></span>{streak}</button>
          <Notifications state={state} />
          <a className="chip glass" href="#/settings" aria-label="Settings" aria-current={screen === "settings" ? "page" : undefined}><Icon name="settings" /></a>
        </header>
        <div className="content">
          <main key={hash} className="enter">
            {screen === "add" ? <AddLesson hasServerKey={hasServerKey} onMessage={setMessage} />
              : screen === "settings" ? <SettingsScreen state={state} hasPasscode={hasPasscode} hasServerKey={hasServerKey} onMessage={setMessage} />
              : screen === "study" && deck ? <Quiz deck={deck} all={mode === "all"} />
              : screen === "results" && deck ? <Results deck={deck} name={state.profile.name} />
              : screen === "deck" && deck ? <DeckDetail deck={deck} />
              : <DeckList decks={state.decks} checking={sync === "checking"} />}
          </main>
          <StreakPanel state={state} />
        </div>
      </div>

      <nav className="tabs" aria-label="Main">
        {links.map((l) => <a key={l.label} href={l.href} aria-current={l.on ? "page" : undefined}><Icon name={l.icon} />{l.short}</a>)}
      </nav>
      {streakOpen && <StreakDialog state={state} study={study} onClose={() => setStreakOpen(false)} />}
      <div className="toast-area" role="status">{message && <p className="toast">{message}</p>}</div>
    </div>
  );
}
