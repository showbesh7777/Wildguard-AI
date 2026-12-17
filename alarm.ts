// Browser-only alarm helpers: a long wailing siren, vibration and system notifications.

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}

/** Must run inside a tap/click once, so the browser allows the alarm to sound later. */
export function unlockAudio() {
  const ctx = getCtx();
  if (!ctx) return false;
  if (ctx.state === "suspended") void ctx.resume();
  const buffer = ctx.createBuffer(1, 1, 22050);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start(0);
  return true;
}

export function isAudioUnlocked() {
  return audioCtx?.state === "running";
}

/** Plays a loud rising-and-falling siren for `seconds`. Returns a stop function. */
export function startSiren(seconds: number): () => void {
  const ctx = getCtx();
  if (!ctx) return () => {};
  if (ctx.state === "suspended") void ctx.resume();

  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.connect(ctx.destination);

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = "sawtooth";
  osc2.type = "square";
  osc1.connect(gain);
  osc2.connect(gain);

  const t0 = ctx.currentTime;
  gain.gain.exponentialRampToValueAtTime(0.5, t0 + 0.1);
  const cycle = 1.2;
  for (let t = 0; t < seconds; t += cycle) {
    osc1.frequency.setValueAtTime(620, t0 + t);
    osc1.frequency.linearRampToValueAtTime(1450, t0 + t + cycle / 2);
    osc1.frequency.linearRampToValueAtTime(620, t0 + t + cycle);
    osc2.frequency.setValueAtTime(310, t0 + t);
    osc2.frequency.linearRampToValueAtTime(725, t0 + t + cycle / 2);
    osc2.frequency.linearRampToValueAtTime(310, t0 + t + cycle);
  }
  const end = t0 + seconds;
  gain.gain.setValueAtTime(0.5, end - 0.2);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  osc1.start(t0);
  osc2.start(t0);
  osc1.stop(end);
  osc2.stop(end);

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      osc1.stop();
      osc2.stop();
    } catch {
      /* already stopped */
    }
    gain.disconnect();
  };
}

/** Repeating strong vibration for `seconds`. Returns a stop function. */
export function startVibration(seconds: number): () => void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return () => {};
  const pulse = () => navigator.vibrate([900, 300, 900, 300]);
  pulse();
  const id = window.setInterval(pulse, 2400);
  const timeout = window.setTimeout(() => stop(), seconds * 1000);
  function stop() {
    window.clearInterval(id);
    window.clearTimeout(timeout);
    navigator.vibrate(0);
  }
  return stop;
}

export async function registerAlertWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/alert-sw.js");
  } catch {
    return null;
  }
}

export async function showAlertNotification(title: string, body: string, image?: string | null) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const options: NotificationOptions & { vibrate?: number[]; image?: string; renotify?: boolean } = {
    body,
    icon: "/favicon.ico",
    tag: "wildguard-warning",
    renotify: true,
    requireInteraction: true,
    vibrate: [900, 300, 900, 300, 900],
    ...(image ? { image } : {}),
  };
  try {
    const reg = await navigator.serviceWorker?.getRegistration("/alert-sw.js");
    if (reg) {
      await reg.showNotification(title, options);
      return;
    }
  } catch {
    /* fall through */
  }
  try {
    new Notification(title, options);
  } catch {
    /* some phones only allow service-worker notifications */
  }
}
