"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ACTIVE, checkpoint, clearJourney, openSlot, resumePath, snapshot, type Slot } from "../../shared/journey";
import "./load.css";

function hero(raw: string | undefined) {
  try {
    const value = JSON.parse(raw ?? "null");
    if (typeof value === "string" && value) return value;
  } catch {}
  return "Nameless";
}

async function post(path: string, data: object) {
  const response = await fetch("/api/auth/" + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error();
}

export default function LoadGame() {
  const router = useRouter();
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape" || (e.key.toLowerCase() === "q" && !(e.target instanceof HTMLInputElement))) router.push("/");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [router]);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [guest, setGuest] = useState("");

  async function refresh() {
    const response = await fetch("/api/save", { cache: "no-store" });
    if (response.status === 401) return setSlot(null);
    if (!response.ok) throw new Error();
    setSlot(await response.json());
  }

  useEffect(() => {
    if (localStorage.getItem("greyfall.prologue") === "1") setGuest(hero(localStorage.getItem("greyfall.hero") ?? undefined));
    refresh().catch(() => setError("Could not reach your saves. Try again.")).finally(() => setBusy(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      if (register) await post("sign-up/email", { email, password, name: "Traveller" });
      else await post("sign-in/email", { email, password });
      await refresh();
    } catch {
      setError(register ? "Could not create the account. Try signing in." : "Could not sign in. Check your email and password.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await post("sign-out", {});
      sessionStorage.removeItem(ACTIVE);
      clearJourney(sessionStorage);
      setSlot(null);
      setRegister(false);
      setError("");
    } catch {
      setError("Could not sign out. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function play(slot: Slot, copy = false) {
    setBusy(true);
    setError("");
    try {
      if (copy) {
        const data = snapshot(localStorage);
        const response = await fetch("/api/save", {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ player: slot.player, revision: 0, data }),
        });
        if (!response.ok) throw new Error();
        slot = { ...slot, data, revision: (await response.json()).revision };
      }
      openSlot(slot);
      location.assign(resumePath(sessionStorage));
    } catch {
      setError("Could not open this journey. Reload to check the latest save.");
      setBusy(false);
    }
  }

  return (
    <main className="loadGame">
      <section aria-labelledby="loadTitle">
        <h1 id="loadTitle">{!slot && register ? "Create account" : "Load Game"}</h1>
        {slot ? (
          <>
            <p>{slot.email}</p>
            {slot.revision ? (
              <>
                <h2>{hero(slot.data.hero)}</h2>
                <p>{checkpoint(slot.data.rest)?.name ?? "The Landing"}<br />{slot.updated && new Date(slot.updated).toLocaleString()}</p>
                <button className="btn" disabled={busy} onClick={() => play(slot)}>Continue</button>
              </>
            ) : (
              <>
                <p>No journey saved to this account yet.</p>
                {guest && <button className="btn" disabled={busy} onClick={() => play(slot, true)}>Copy {guest} to account</button>}
                <button className="btn" disabled={busy} onClick={() => play(slot)}>New journey</button>
              </>
            )}
            <button disabled={busy} onClick={signOut}>Sign out</button>
          </>
        ) : (
          <form onSubmit={submit}>
            <label>Email<input name="email" type="email" autoComplete="username" required /></label>
            <label>Password<input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 10 : undefined} maxLength={128} /></label>
            {register && <small>Use at least 10 characters.</small>}
            <button className="btn" disabled={busy}>{busy ? "Please wait" : register ? "Create account" : "Sign in"}</button>
            <button type="button" disabled={busy} onClick={() => { setRegister(!register); setError(""); }}>
              {register ? "Back to sign in" : "Create account"}
            </button>
          </form>
        )}
        {error && <p role="alert">{error}</p>}
        <Link href="/">Back to title</Link>
      </section>
    </main>
  );
}
