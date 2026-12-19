"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { planOf, studyLink, toStudy } from "@/lib/decks/plan";
import { mistakes } from "@/lib/decks/review";
import { count, streakLength, studyNext, useStore } from "@/lib/decks/store";
import { startSync, useSyncStatus } from "@/lib/sync/client";
import { Calendar } from "../calendar/Calendar";
import { AddLesson } from "../decks/AddLesson";
import { DeckDetail } from "../decks/DeckDetail";
import { DeckList } from "../decks/DeckList";
import { ExamLink, ExamScreen } from "../exam/ExamScreen";
import { MilestoneDialog } from "../progress/MilestoneDialog";
import { ProgressScreen } from "../progress/ProgressScreen";
import { SettingsScreen } from "../settings/SettingsScreen";
import { SignOutDialog } from "../settings/SignOutDialog";
import { Buddy, Icon } from "../shared/icons";
import { StreakDialog } from "../streak/StreakDialog";
import { StreakPanel } from "../streak/StreakPanel";
import { Mistakes } from "../study/Mistakes";
import { Practice } from "../study/Practice";
import { Quiz } from "../study/Quiz";
import { Results } from "../study/Results";
import { TimerAlert, TimerButton } from "../timer/TimerParts";
import { TimerDialog } from "../timer/TimerDialog";
import { decksIn } from "@/lib/subjects/subjects";
import { SubjectQuiz } from "../subjects/SubjectQuiz";
import { Notifications, unreadNotices } from "./Notifications";
import "./styles/shell.css";

/** What a message at the bottom can offer, such as bringing back a deleted event. */
export type Say = (text: string, undo?: () => void) => void;

/** A subject's name from the address. One typed by hand can be broken. */
const readName = (text: string) => { try { return decodeURIComponent(text); } catch { return ""; } };
const onHash = (run: () => void) => { addEventListener("hashchange", run); return () => removeEventListener("hashchange", run); };

export function AppShell({ hasPasscode, hasServerKey }: { hasPasscode: boolean; hasServerKey: boolean }) {
  const state = useStore();
  const sync = useSyncStatus();
  const hash = useSyncExternalStore(onHash, () => location.hash, () => "");
  const [, screen = "", id = "", mode = ""] = hash.split("/");
  const [streakOpen, setStreakOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const opener = useRef<HTMLElement>(null);
  const openNotices = (e: MouseEvent<HTMLElement>) => { opener.current = e.currentTarget; setNoticesOpen(!noticesOpen); };
  /* Escape puts the focus back. A click leaves it, so Enter still works in a quiz. */
  const closeNotices = useCallback((refocus = false) => { setNoticesOpen(false); if (refocus) opener.current?.focus(); }, []);
  const [message, showMessage] = useState<{ text: string; undo?: () => void }>();
  const setMessage = useCallback<Say>((text, undo) => showMessage({ text, undo }), []);
  const { dark, font } = state?.settings ?? {};

  useEffect(() => {
    if (!font) return;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.dataset.font = font;
  }, [dark, font]);
  useEffect(() => startSync(), []);
  useEffect(() => { scrollTo(0, 0); }, [hash]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => showMessage(undefined), message.undo ? 10_000 : 5000);
    return () => clearTimeout(timer);
  }, [message]);

  if (!state) return null;

  const deck = state.decks.find((d) => d.id === id);
  const next = studyNext(state);
  const study = next ? studyLink(state, next) : "#/add";
  const onDecks = !["settings", "add", "calendar", "mistakes", "practice", "progress", "exam"].includes(screen);
  const streak = streakLength(state);
  const due = state.decks.reduce((n, d) => n + toStudy(state, d), 0);
  const wrong = state.decks.reduce((n, d) => n + mistakes(d).length, 0);
  const subject = screen === "subject" ? readName(id) : "", inQuiz = ["study", "practice", "subject", "exam"].includes(screen);
  const unread = state.settings.quiet ? 0 : unreadNotices(state).length;
  const bell = state.settings.quiet ? "quiet" : "bell";
  const flame = <span className={state.streakDays.includes(state.today) ? "lit" : ""}><Icon name="flame" size={28} /></span>;
  const logo = <a href="#/" className="logo"><Buddy mood="adelyn" size={44} />Adelyn</a>;
  const here = (on: boolean) => (on ? "page" as const : undefined);
  const askSignOut = () => hasPasscode ? setSigningOut(true) : setMessage("There’s no passcode set here, so there’s nothing to sign out of.");

  return (
    <div className="shell">
      {/* Everything is in one labeled sidebar, in place of the top right buttons and the deck list (ark, 2026-12-18). */}
      <aside className="side glass">
        {logo}
        <nav aria-label="Main">
          <a className="nav" href="#/" aria-current={here(onDecks)}><Icon name="decks" size={28} /><span>My Decks</span></a>
          <a className="nav" href={study}><Icon name="study" size={28} /><span>Study</span>{due > 0 && <b aria-label={`${due} to study`}>{due}</b>}</a>
          <a className="nav" href="#/mistakes" aria-current={here(screen === "mistakes" || screen === "practice")}><Icon name="mistakes" size={28} /><span>Mistakes</span>{wrong > 0 && <b aria-label={`${wrong} to fix`}>{wrong}</b>}</a>
          <ExamLink side here={screen === "exam"} />
          <a className="nav" href="#/add" aria-current={here(screen === "add")}><Icon name="add" size={28} /><span>Add Lesson</span></a>
          <a className="nav" href="#/calendar" aria-current={here(screen === "calendar")}><Icon name="calendar" size={28} /><span>Calendar</span></a>
          <TimerButton onClick={() => setTimerOpen(true)} />
          <a className="nav" href="#/progress" aria-current={here(screen === "progress")}><Icon name="progress" size={28} /><span>Progress</span></a>
          <button className="nav" aria-haspopup="dialog" onClick={() => setStreakOpen(true)}>{flame}<span>Streak</span>{streak > 0 && <b>{count(streak, "day")}</b>}</button>
          <button className="nav" aria-expanded={noticesOpen} onClick={openNotices}><Icon name={bell} size={28} /><span>Reminders</span>{unread > 0 && <b aria-label={`${unread} unread`}>{unread}</b>}</button>
          <a className="nav last" href="#/settings" aria-current={here(screen === "settings")}><Icon name="settings" size={28} /><span>Settings</span></a>
          <button className="nav" onClick={askSignOut}><Icon name="out" size={28} /><span>Sign Out</span></button>
        </nav>
      </aside>

      <div className={`stage ${["study", "results", "settings", "add", "mistakes", "practice", "progress", "subject", "exam"].includes(screen) ? "focused" : screen === "calendar" ? "whole" : ""}`}>
        <header className="top">
          {logo}
          <TimerButton chip onClick={() => setTimerOpen(true)} />
          <button className="chip glass" aria-expanded={noticesOpen} aria-label={`Reminders, ${unread} unread`} onClick={openNotices}><Icon name={bell} size={26} />{unread > 0 && <span className="unread" />}</button>
        </header>
        <div className="content">
          <main key={hash} className="enter">
            {screen === "add" ? <AddLesson decks={state.decks} hasServerKey={hasServerKey} from={deck?.lesson ? deck : undefined} onMessage={setMessage} />
              : screen === "settings" ? <SettingsScreen state={state} hasServerKey={hasServerKey} onMessage={setMessage} onSignOut={askSignOut} />
              : screen === "calendar" ? <Calendar state={state} open={id} onMessage={setMessage} />
              : screen === "study" && deck ? <Quiz deck={deck} mode={mode === "all" || mode === "plan" ? mode : "due"} plan={planOf(state, deck.id)} />
              : subject && decksIn(state.decks, subject).length ? <SubjectQuiz state={state} subject={subject} all={mode === "all"} />
              : screen === "exam" ? <ExamScreen state={state} />
              : screen === "practice" ? <Practice decks={state.decks} deckId={id} />
              : screen === "mistakes" ? <Mistakes decks={state.decks} />
              : screen === "progress" ? <ProgressScreen state={state} />
              : screen === "results" && deck ? <Results deck={deck} name={state.profile.name} plan={planOf(state, deck.id)} />
              : screen === "deck" && deck ? <DeckDetail deck={deck} state={state} />
              : <DeckList state={state} checking={sync === "checking"} />}
          </main>
          {screen !== "calendar" && <StreakPanel state={state} />}
        </div>
      </div>

      <nav className="tabs" aria-label="Main">
        <a href="#/" aria-current={here(onDecks)}><Icon name="decks" size={28} />Decks</a>
        <a href={study}><Icon name="study" size={28} />Study</a>
        <a href="#/calendar" aria-current={here(screen === "calendar")}><Icon name="calendar" size={28} />Calendar</a>
        <button aria-haspopup="dialog" onClick={() => setStreakOpen(true)}>{flame}Streak</button>
        <a href="#/settings" aria-current={here(screen === "settings")}><Icon name="settings" size={28} />Settings</a>
      </nav>
      {streakOpen && <StreakDialog state={state} study={study} onClose={() => setStreakOpen(false)} />}
      {/* In a quiz the focus doesn't stay on the timer's button, so Enter and the number keys still answer. */}
      {timerOpen && <TimerDialog state={state} onClose={() => { setTimerOpen(false); if (inQuiz && document.activeElement instanceof HTMLElement) document.activeElement.blur(); }} />}
      {["", "results", "deck", "progress", "mistakes"].includes(screen) && !streakOpen && !timerOpen && !signingOut && !noticesOpen && <MilestoneDialog state={state} />}
      <TimerAlert hidden={timerOpen} />
      {noticesOpen && <Notifications state={state} onClose={closeNotices} />}
      {signingOut && <SignOutDialog onClose={() => setSigningOut(false)} onMessage={setMessage} />}
      <div className="toast-area" role="status">{message && <p className="toast">{message.text}{message.undo && <button onClick={() => { showMessage(undefined); message.undo?.(); }}>Undo</button>}</p>}</div>
    </div>
  );
}
