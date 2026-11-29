/** Browser text-to-speech made reliable: best-voice pick, sentence queue (avoids Chrome's ~15s cut-off), speech-friendly text. */

const ROBOTIC = /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|agnes|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;

function score(v: SpeechSynthesisVoice): number {
  let s = 0;
  if (/natural|neural|premium|enhanced|online/i.test(v.name)) s += 60;
  if (/google/i.test(v.name)) s += 35;
  if (/samantha|ava|serena|daniel|karen|moira|tessa|siri|aria|jenny|libby|ryan|sonia/i.test(v.name)) s += 30;
  if (/^en[-_](US|GB|IN|AU)/i.test(v.lang)) s += 10;
  if (/^en[-_]US/i.test(v.lang)) s += 2;
  if (v.default) s += 1;
  return s;
}

/** English voices, best first. Empty until the browser has loaded its voice list. */
export function englishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  return window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang) && !ROBOTIC.test(v.name)).sort((a, b) => score(b) - score(a));
}

/** Reads naturally: no symbols the engine would pronounce. */
export function speechText(s: string): string {
  return s
    .replace(/[“”"]/g, "")
    .replace(/\s*[·•|]\s*/g, ", ")
    .replace(/\s*[→–—]\s*/g, ", ")
    .replace(/×/g, " times")
    .replace(/&/g, " and ")
    .replace(/\//g, " or ")
    .replace(/\bvs\.?\b/gi, "versus")
    .replace(/\bPR\b/g, "P R")
    .replace(/\s+/g, " ")
    .trim();
}

function chunks(text: string): string[] {
  const out: string[] = [];
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    let rest = sentence;
    while (rest.length > 170) {
      const cut = Math.max(rest.lastIndexOf(", ", 170), rest.lastIndexOf(" ", 170));
      out.push(rest.slice(0, cut > 40 ? cut : 170).trim());
      rest = rest.slice(cut > 40 ? cut : 170).trim();
    }
    if (rest) out.push(rest);
  }
  return out;
}

const live: SpeechSynthesisUtterance[] = []; // keeps utterances referenced; browsers drop them mid-speech otherwise

/** Speaks the text one sentence at a time. Calls onEnd once, after the last sentence (or on failure). Returns a cancel function. */
export function speak(text: string, opts: { voice?: SpeechSynthesisVoice | null; rate?: number; onEnd?: () => void }): () => void {
  const synth = window.speechSynthesis;
  const parts = chunks(speechText(text));
  let dead = false;
  let n = 0;
  const finish = () => { if (dead) return; dead = true; clearTimeout(guard); live.length = 0; opts.onEnd?.(); };
  const rate = opts.rate ?? 1;
  const guard = setTimeout(finish, (text.length / 12 / rate + 4) * 1000); // never stall the tour if the engine goes quiet
  const next = () => {
    if (dead) return;
    if (n >= parts.length) return finish();
    const u = new SpeechSynthesisUtterance(parts[n++]);
    if (opts.voice) { u.voice = opts.voice; u.lang = opts.voice.lang; }
    u.rate = rate;
    u.pitch = 1;
    u.onend = next;
    u.onerror = (e) => { if (e.error === "canceled" || e.error === "interrupted") return; finish(); };
    live.push(u);
    synth.speak(u);
  };
  synth.cancel();
  const start = setTimeout(next, 120); // speaking straight after cancel() can be swallowed
  return () => { dead = true; clearTimeout(start); clearTimeout(guard); synth.cancel(); };
}
