#!/usr/bin/env python3
"""Bande-son du motion design : musique d'ambiance et effets sonores, synthétisés (aucun fichier externe, aucun droit).
Usage : python3 make-audio.py <dossier de sortie>   -> musique.wav, effets.wav, bande-son.wav
Les durées des scènes sont lues dans index.html : changer une scène change la bande-son en conséquence.
Niveaux : effets sonores à -25 dBFS (crête), musique d'ambiance à -17 dBFS (crête), réglables ci-dessous."""
import re, sys, wave, pathlib
import numpy as np

SR = 44100
SFX_PEAK_DB = -25.0     # crête des effets sonores, en dB pleine échelle
MUSIC_PEAK_DB = -17.0   # crête de la musique d'ambiance

here = pathlib.Path(__file__).parent
html = (here / "index.html").read_text(encoding="utf-8")
scenes = []
for m in re.finditer(r"\{ dur: ([0-9.]+),([^}]{0,80})", html):
    k = re.search(r'kicker: "([^"]+)"', m.group(2))
    scenes.append((float(m.group(1)), k.group(1) if k else ("intro" if "intro" in m.group(2) else "outro")))
starts = np.cumsum([0] + [d for d, _ in scenes])[:-1]
TOTAL = float(sum(d for d, _ in scenes))
N = int(TOTAL * SR)
t_all = np.arange(N) / SR
rng = np.random.default_rng(7)

def db(x): return 10 ** (x / 20)
def env_exp(n, tau): return np.exp(-np.arange(n) / (tau * SR))
def smooth(n, a, r):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na) ** 2
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e

# ---------------- Effets sonores ----------------
def pop(freq=620):
    n = int(0.16 * SR); t = np.arange(n) / SR
    f = freq * (1 - 0.45 * np.minimum(t / 0.08, 1))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.035)
    s[:60] += rng.normal(0, 0.15, 60) * np.linspace(1, 0, 60)  # léger clic d'attaque
    return s
def tick(freq=1900):
    n = int(0.06 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * freq * t) * env_exp(n, 0.012)
def chime(base=880):
    n = int(1.1 * SR); t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * base * r * t) for a, r in ((1, 1), (0.5, 1.5), (0.3, 2.0), (0.15, 3.0)))
    return s * env_exp(n, 0.28) * smooth(n, 0.004, 0)
def whoosh(dur=0.55, up=True):
    n = int(dur * SR)
    x = rng.normal(0, 1, n)
    out = np.zeros(n); y = 0.0
    sweep = np.linspace(0, 1, n) if up else np.linspace(1, 0, n)
    cut = 250 + 5200 * sweep ** 1.5
    a = 1 - np.exp(-2 * np.pi * cut / SR)
    for i in range(n):  # filtre passe-bas à fréquence balayée
        y += a[i] * (x[i] - y); out[i] = y
    out = out - np.convolve(out, np.ones(220) / 220, mode="same")  # retire le grave
    return out * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
def swell(dur=1.4):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * np.cumsum(180 + 420 * (t / dur) ** 2) / SR) + 0.4 * rng.normal(0, 1, n) * (t / dur)
    return s * np.sin(np.pi * 0.5 * np.minimum(t / dur, 1)) ** 3 * np.linspace(1, 0.2, n)

events = []  # (temps en s, son, gain relatif)
def add(t, snd, g=1.0): events.append((t, snd, g))
for i, ((d, kind), t0) in enumerate(zip(scenes, starts)):
    if kind == "intro":
        add(0.2, swell(), 0.8); add(1.1, pop(520), 0.8); add(2.0, pop(700), 0.6); continue
    if kind == "outro":
        add(t0 + 0.05, whoosh(), 0.7); add(t0 + 0.2, pop(560), 0.8); add(t0 + 0.9, pop(660), 0.7); add(t0 + 1.6, chime(784), 0.9); continue
    add(t0, whoosh(), 0.7)                       # entrée de la scène
    add(t0 + 0.15, pop(600), 0.7); add(t0 + 0.37, pop(720), 0.6); add(t0 + 0.8, pop(900), 0.35)  # titre, sous-titre
    if kind == "Votre ligne éditoriale":
        for j in range(5): add(t0 + 1.6 + j * 0.25, tick(1700 + 120 * j), 0.5)
    if kind == "La relecture":
        for j in range(4): add(t0 + 0.3 + j * 0.25, tick(1500 + 150 * j), 0.5)
        add(t0 + 3.0, pop(480), 0.7); add(t0 + 3.5, chime(988), 0.6)
    if kind == "Un moteur qui apprend":
        add(t0 + 2.4, chime(880), 0.9); add(t0 + 3.6, chime(1046), 0.9); add(t0 + 2.6, pop(640), 0.5)
    if kind == "Au-delà d'un post":
        for j in range(6): add(t0 + 0.4 + j * 0.4, pop(480 + 70 * j), 0.6)
        add(t0 + 3.0, pop(700), 0.7)
    if kind == "Les résultats":
        for j in range(7): add(t0 + 0.3 + j * 0.18, tick(1200 + 140 * j), 0.5)
        for j in range(3): add(t0 + 1.8 + j * 0.3, pop(820), 0.5)
    if kind == "À plusieurs":
        add(t0 + 2.6, chime(880), 1.0); add(t0 + 3.0, pop(700), 0.5)
    if kind == "Le bon moment":
        for j in range(4): add(t0 + 0.95 + j * 0.45, pop(560 + 60 * j), 0.6)
        add(t0 + 2.8, pop(760), 0.7)

def mix(evts):
    L = np.zeros(N); R = np.zeros(N)
    for t, snd, g in evts:
        i = int(t * SR)
        if i >= N: continue
        seg = snd[: N - i] * g
        pan = rng.uniform(-0.25, 0.25)
        L[i:i + len(seg)] += seg * (1 - max(pan, 0)); R[i:i + len(seg)] += seg * (1 + min(pan, 0))
    return np.stack([L, R], 1)

sfx = mix(events)
sfx *= db(SFX_PEAK_DB) / np.abs(sfx).max()

# ---------------- Musique d'ambiance ----------------
BPM = 84; beat = 60 / BPM; bar = 4 * beat
note = lambda m: 440.0 * 2 ** ((m - 69) / 12)
CHORDS = [(48, [52, 55, 59, 62]), (45, [48, 52, 55, 59]), (41, [45, 48, 52, 57]), (43, [47, 50, 55, 59])]  # Do maj7, La m7, Fa maj7, Sol
music = np.zeros((N, 2))
def put(i, x, pan=0.0):
    if i >= N: return
    x = x[: N - i]
    music[i:i + len(x), 0] += x * (1 - max(pan, 0)); music[i:i + len(x), 1] += x * (1 + min(pan, 0))
nbars = int(TOTAL / bar) + 2
for b in range(nbars):
    root, tones = CHORDS[(b // 2) % 4]
    i0 = int(b * bar * SR)
    n = int((bar + 1.2) * SR); t = np.arange(n) / SR
    # nappe : trois sinus légèrement désaccordés par note, attaque lente
    for k, m in enumerate(tones):
        f = note(m)
        pad = sum(np.sin(2 * np.pi * f * (1 + dt) * t + ph) for dt, ph in ((0, 0), (0.0035, 1.3), (-0.0035, 2.1)))
        pad *= (1 + 0.15 * np.sin(2 * np.pi * 0.23 * t + k)) * smooth(n, 0.9, 1.1) * 0.10
        put(i0, pad, pan=(-0.4 + 0.27 * k))
    # basse : la fondamentale, une note par mesure
    nb = int((bar + 0.4) * SR); tb = np.arange(nb) / SR
    put(i0, np.sin(2 * np.pi * note(root - 12) * tb) * smooth(nb, 0.05, 0.6) * 0.30)
    # arpège doux, deux croches par temps
    for s in range(8):
        m = tones[(s * 3) % len(tones)] + 12
        ts = i0 + int(s * beat / 2 * SR)
        npl = int(0.9 * SR); tp = np.arange(npl) / SR
        pl = (np.sin(2 * np.pi * note(m) * tp) + 0.3 * np.sin(2 * np.pi * note(m) * 2 * tp)) * env_exp(npl, 0.18) * 0.09
        put(ts, pl, pan=0.5 if s % 2 else -0.5)
music *= smooth(N, 2.0, 3.5)[:, None]
music *= db(MUSIC_PEAK_DB) / np.abs(music).max()

def write(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
out.mkdir(parents=True, exist_ok=True)
write(out / "musique.wav", music); write(out / "effets.wav", sfx); write(out / "bande-son.wav", music + sfx)
print(f"{TOTAL:.1f} s · {len(events)} effets · effets crête {20*np.log10(np.abs(sfx).max()):.1f} dBFS · musique crête {20*np.log10(np.abs(music).max()):.1f} dBFS")
