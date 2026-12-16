import { useEffect, useState } from "react";
import { ACTIVE, snapshot } from "../../shared/journey";

export function CloudSync() {
  const [error, setError] = useState("");
  useEffect(() => {
    if (!sessionStorage.getItem(ACTIVE)) return;
    let pending = false;
    let stopped = false;
    async function save() {
      const active = sessionStorage.getItem(ACTIVE);
      if (!active || pending || stopped) return;
      const data = snapshot(sessionStorage);
      const { player, revision, saved } = JSON.parse(active);
      const current = JSON.stringify(data);
      if (data.prologue !== "1" || saved === current) return;
      pending = true;
      try {
        const response = await fetch("/api/save", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ player, revision, data }),
          keepalive: document.hidden && current.length < 48000,
        });
        if ([401, 403, 409].includes(response.status)) {
          stopped = true;
          setError("Cloud save paused. Open Load Game to check the account and latest save.");
          return;
        }
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (sessionStorage.getItem(ACTIVE) === active) {
          sessionStorage.setItem(ACTIVE, JSON.stringify({ player, revision: result.revision, saved: current }));
        }
        setError("");
      } catch {
        setError("Cloud save failed. Retrying while this tab is open.");
      } finally {
        pending = false;
      }
    }
    const timer = window.setInterval(save, 5000);
    document.addEventListener("visibilitychange", save);
    window.addEventListener("pagehide", save);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", save);
      window.removeEventListener("pagehide", save);
      void save();
    };
  }, []);
  return error ? <p className="menuToast" role="alert" style={{ animation: "none" }}>{error}</p> : null;
}
