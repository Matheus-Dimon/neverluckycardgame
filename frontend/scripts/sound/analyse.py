"""What a sound is like, in numbers, for when nobody can listen to it: how long it is, its fundamental,
its spectral centroid, how loud it is, and whether something in it rings.

    python scripts/sound/analyse.py <folder of .wav> [--json out.json] [--group]

A pan, a bell or a horn is told from a voice by its partials: they stand still, each at its own
frequency, for a long time. A grunt has partials too, but they slide together as the pitch falls.
So what is looked for is partials of the same frequency (within 12 cents) for at least 180 ms; whether
they are the harmonics of one note (a horn) or of none (metal); and how much of the sound they are.
The centroid and the partials are taken after the A curve, as the ear weighs them: else a thud nobody
minds hides, in energy, the ring everybody hears.

--group: the takes of a scene (name-1, name-2, name-3) in one line, by their median.
Needs numpy, scipy and soundfile (scripts/voices/requirements.txt has them).
"""
import argparse
import json
import re
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import lfilter, resample_poly

RATE = 48000
HOP = 480  # 10 ms
STILL = 12  # cents: a partial that moves more than this is a voice that slides
RINGS = 0.18  # s a partial has to stand still to be heard as a ring


def read(path):
    data, rate = sf.read(path, always_2d=True)
    if rate != RATE:
        data = resample_poly(data, RATE, rate, axis=0)
    return data


def weighted(x):
    """ITU-R BS.1770 K-weighting at 48 kHz."""
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0)
    return lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], x, axis=0)


def as_heard(x):
    """The A curve (IEC 61672), over the whole sound at once."""
    f2 = np.fft.rfftfreq(len(x), 1 / RATE) ** 2
    curve = 1.2589 * (12194 ** 2 * f2 ** 2) / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))
    return np.fft.irfft(np.fft.rfft(x) * curve, len(x))


def db(power):
    return 10 * np.log10(max(power, 1e-12))


def loudness(data):
    """The loudest 400 ms, in LUFS."""
    k = weighted(np.vstack([data, np.zeros((RATE // 2, data.shape[1]))])) ** 2
    total = np.cumsum(np.vstack([np.zeros((1, k.shape[1])), k]), axis=0)
    size = int(0.4 * RATE)
    means = (total[size:] - total[:-size])[:: RATE // 100].sum(axis=1) / size
    return -0.691 + db(means.max())


def heard(mono):
    """From the first to the last 10 ms within 40 dB of the loudest: (start, end), in samples."""
    n = len(mono) // HOP
    level = np.sqrt((mono[: n * HOP].reshape(n, HOP) ** 2).mean(axis=1))
    on = np.flatnonzero(level > level.max() * 0.01) if level.max() > 0 else []
    return (0, 0) if len(on) == 0 else (on[0] * HOP, (on[-1] + 1) * HOP)


def fundamental(mono):
    """The pitch every 10 ms where there is one, by normalised autocorrelation, 45 to 900 Hz."""
    x = resample_poly(mono, 1, 4)
    rate, size, hop = RATE // 4, int(0.046 * RATE / 4), HOP // 4
    low, high = int(rate / 900), int(rate / 45)
    top = np.sqrt((x ** 2).mean()) if len(x) else 0
    out, frames = [], 0
    for at in range(0, len(x) - size - high, hop):
        a = x[at: at + size]
        if np.sqrt((a ** 2).mean()) < top * 0.25:
            continue
        frames += 1
        a = a - a.mean()
        b = x[at: at + size + high]
        cross = np.correlate(b, a, 'valid')[: high + 1]
        power = np.cumsum(np.concatenate([[0], b ** 2]))
        norm = np.sqrt((a ** 2).sum() * np.maximum(power[size: size + high + 1] - power[: high + 1], 1e-12))
        r = cross / norm
        best = r[low:].max()
        if best < 0.62:
            continue
        # The first peak nearly as high as the highest, not a multiple of it
        for lag in range(low, high):
            if r[lag] >= best * 0.93 and r[lag] >= r[lag - 1] and r[lag] >= r[lag + 1]:
                out.append(rate / lag)
                break
    return np.array(out), (len(out) / frames if frames else 0)


def spectra(mono, size=4096):
    pad = np.concatenate([np.zeros(size // 2), mono, np.zeros(size)])
    frames = np.lib.stride_tricks.sliding_window_view(pad, size)[::HOP]
    return np.abs(np.fft.rfft(frames * np.hanning(size), axis=1)) ** 2


def partials(mono):
    """The partials that stand still for RINGS seconds: [(frequency, seconds, power)]."""
    size = 4096
    power = spectra(mono, size)
    if not power.size or power.max() <= 0:
        return [], 1
    level = 10 * np.log10(power + 1e-14)
    ceiling, width = level.max(), RATE / size
    low, high = int(180 / width), int(9000 / width)
    open_, done = [], []
    for t, frame in enumerate(level):
        peaks = []
        if frame.max() > ceiling - 40:
            for k in range(low, high):
                if frame[k] <= frame[k - 1] or frame[k] < frame[k + 1] or frame[k] < ceiling - 40:
                    continue
                # A partial stands out of what is round it: noise has peaks too, but not these
                if frame[k] - np.median(frame[max(0, k - 22): k + 23]) < 13:
                    continue
                a, b, c = frame[k - 1: k + 2]
                peaks.append(((k + 0.5 * (a - c) / (a - 2 * b + c + 1e-12)) * width, power[t, k - 1: k + 2].sum()))
        used, still = set(), []
        for track in open_:
            near = [(abs(np.log2(f / track['f'][-1])), i) for i, (f, _) in enumerate(peaks) if i not in used]
            step, i = min(near, default=(9, None))
            if step < 0.018:
                used.add(i)
                track['f'].append(peaks[i][0]); track['p'].append(peaks[i][1]); track['last'] = t
                still.append(track)
            elif t - track['last'] <= 2:
                still.append(track)
            else:
                done.append(track)
        open_ = still + [{'f': [f], 'p': [p], 'last': t} for i, (f, p) in enumerate(peaks) if i not in used]
    out = []
    need = int(RINGS * RATE / HOP)
    for track in done + open_:
        f = 1200 * np.log2(np.array(track['f']) / np.median(track['f']))
        # The longest stretch without moving
        best, begin = (0, 0), 0
        for end in range(1, len(f) + 1):
            while np.ptp(f[begin:end]) > 2 * STILL:
                begin += 1
            best = max(best, (end - begin, begin))
        if best[0] >= need:
            span = slice(best[1], best[1] + best[0])
            out.append((float(np.median(track['f'][span])), best[0] * HOP / RATE, float(np.sum(track['p'][span]))))
    return sorted(out, key=lambda one: -one[2]), float(power.sum())


def of_one_note(found):
    """How many of the partials fit the harmonics of the note that fits most of them."""
    if len(found) < 3:
        return len(found) == 0
    f = np.array([one[0] for one in found[:12]])
    best = 0
    for note in np.arange(60, 700, 0.5):
        n = np.round(f / note)
        best = max(best, np.mean((n >= 1) & (n <= 24) & (np.abs(f / note - n) < 0.02 * np.sqrt(n))) if n.max() <= 24 else 0)
    return best >= 0.8


def analyse(path):
    data = read(path)
    mono = data.mean(axis=1)
    start, end = heard(mono)
    if end == start:
        return {'seconds': 0}
    cut = mono[start:end]
    pitch, voiced = fundamental(cut)
    ear = as_heard(cut)
    power = spectra(ear, 2048).sum(axis=0)
    freq = np.fft.rfftfreq(2048, 1 / RATE)
    rings, total = partials(ear)
    third = max(1, len(pitch) // 3)
    return {
        'seconds': round((end - start) / RATE, 2),
        'lufs': round(float(loudness(data)), 1),
        'peak': round(float(20 * np.log10(np.abs(data).max() + 1e-9)), 1),
        'pitch': [round(float(np.median(part))) for part in (pitch[:third], pitch, pitch[-third:])] if len(pitch) >= 4 else None,
        'voiced': round(float(voiced), 2),
        'centroid': round(float((power * freq).sum() / power.sum())),
        'rings': len(rings),
        'ringSeconds': round(max([one[1] for one in rings], default=0), 2),
        'ringShare': round(sum(one[2] for one in rings) / total, 3),
        'ringAt': [round(one[0]) for one in rings[:6]],
        'metal': bool(rings) and not of_one_note(rings),
    }


def middle(takes):
    """The takes of one scene in one line: the median of each number, the worst of what rings."""
    known = [one for one in takes if one['seconds']]
    if not known:
        return {'seconds': 0}
    mid = lambda key: round(float(np.median([one[key] for one in known])), 3)
    pitches = [one['pitch'] for one in known if one['pitch']]
    return {
        'seconds': mid('seconds'), 'lufs': mid('lufs'), 'peak': max(one['peak'] for one in known),
        'pitch': [round(float(np.median(part))) for part in zip(*pitches)] if pitches else None, 'voiced': mid('voiced'),
        'centroid': round(mid('centroid')), 'rings': max(one['rings'] for one in known), 'ringSeconds': max(one['ringSeconds'] for one in known),
        'ringShare': max(one['ringShare'] for one in known), 'ringAt': max(known, key=lambda one: one['ringShare'])['ringAt'],
        'metal': any(one['metal'] for one in known),
    }


if __name__ == '__main__':
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument('folder', type=Path)
    ask.add_argument('--json', type=Path)
    ask.add_argument('--group', action='store_true')
    args = ask.parse_args()
    all_ = {}
    for path in sorted(p for p in args.folder.iterdir() if p.suffix.lower() in ('.wav', '.ogg', '.mp3', '.flac')):
        name = re.sub(r'-\d+$', '', path.stem) if args.group else path.stem
        all_.setdefault(name, []).append(analyse(path))
    result = {name: middle(takes) for name, takes in all_.items()}
    if args.json:
        args.json.write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f"{'':30} {'s':>5} {'LUFS':>6} {'peak':>6} {'pitch (Hz)':>14} {'voiced':>6} {'centr.':>6}  what rings (partials that stand still)")
    for name, one in result.items():
        if not one['seconds']:
            print(f'{name:30} silent')
            continue
        pitch = '>'.join(str(v) for v in one['pitch']) if one['pitch'] else '-'
        rings = f"{one['rings']} up to {one['ringSeconds']:.2f} s, {one['ringShare'] * 100:.0f} % {'metal' if one['metal'] else 'one note'} {one['ringAt']}" if one['rings'] else '-'
        print(f"{name:30} {one['seconds']:5.2f} {one['lufs']:6.1f} {one['peak']:6.1f} {pitch:>14} {one['voiced'] * 100:5.0f}% {one['centroid']:6}  {rings}")
