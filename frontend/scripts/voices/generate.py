"""
The voices of the game, made on this machine with Kokoro-82M (Apache-2.0), one line at a time.

  node scripts/voices/csv.mjs                      # the list, from src/audio/voiceManifest.js
  scripts/voices/.venv/Scripts/python scripts/voices/generate.py [--only MAGE.] [--lang pt] [--force]

The two languages may be made at the same time, one process each (--lang pt, --lang en).

For each line: Kokoro speaks it with the voice of the casting (src/audio/casting.js); it is then made
into its character (a longer pause at each stop, pitch in semitones, echo, drive), its silences are trimmed, its level is evened
out, and it must fit the time its moment leaves (longestMs): when it does not, it is spoken again a
little faster, three times at most. Written to public/voices/<lang>/<id>.<hash>.mp3, with index.json
saying which file each line has; a line already made with the same words and settings is skipped.

A voice may be a blend, 'pm_alex+am_puck': the average of the model's voices named, the first of which
says the language. A line with a `second` voice is said by two, a sentence each (the twins of the Story).

One line at a time and one model loaded: the machine has 8 GB.
"""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve, resample_poly

HERE = Path(__file__).resolve().parent
FRONTEND = HERE.parent.parent
OUT = FRONTEND / 'public' / 'voices'
CACHE = HERE / '.cache'
RATE = 24000
LANG_CODE = {'p': 'p', 'a': 'a', 'b': 'b'}  # the first letter of a Kokoro voice says its language


def character(audio, pitch, echo, drive):
    """The base voice made into the character: higher or lower, with a room, roughened."""
    if pitch:
        # Read faster or slower: the pitch moves (and the length, made up for by Kokoro's speed)
        ratio = 2 ** (pitch / 12)
        up, down = int(round(1000 / ratio)), 1000
        audio = resample_poly(audio, up, down)
    if drive:
        k = 1 + drive * 6
        audio = np.tanh(audio * k) / np.tanh(k)
    if echo:
        taps = ((85, echo), (170, echo * 0.5), (260, echo * 0.25))
        out = np.zeros(len(audio) + int(RATE * 0.26) + 1)
        out[:len(audio)] += audio
        for delay_ms, gain in taps:
            d = int(RATE * delay_ms / 1000)
            out[d:d + len(audio)] += audio * gain
        audio = out
    return audio


def hall(audio, much, seconds=1.9):
    """The voice in a great hall of stone: the same one for every line (a fixed seed), with its highs gone first."""
    noise = np.random.default_rng(7).standard_normal(int(RATE * seconds))
    t = np.arange(len(noise)) / RATE
    dark = np.convolve(noise, np.ones(9) / 9, mode='same')
    walls = np.where(t < 0.3, noise * 0.35 + dark, dark) * np.exp(-t * 3.4)
    walls[:int(RATE * 0.028)] = 0  # the time the walls take to answer
    walls /= np.sqrt(np.sum(walls ** 2))
    wet = fftconvolve(audio, walls)
    out = wet * much
    out[:len(audio)] += audio
    return out


def breathe(audio, text, extra=0.32, floor_db=-38, least=0.06):
    """A longer silence at each stop inside the line: the longest silences there are, as many as the text has stops."""
    stops = len(re.findall(r'[.?!]\s+\S', text))
    quiet = np.abs(audio) <= 10 ** (floor_db / 20) * max(np.abs(audio).max(), 1e-9)
    edges = np.flatnonzero(np.diff(np.concatenate(([0], quiet.astype(int), [0]))))
    runs = [(a, b) for a, b in zip(edges[::2], edges[1::2]) if b - a >= RATE * least and a > 0 and b < len(audio)]
    gap = np.zeros(int(RATE * extra))
    for a, b in sorted(sorted(runs, key=lambda r: r[0] - r[1])[:stops], reverse=True):
        audio = np.concatenate((audio[:(a + b) // 2], gap, audio[(a + b) // 2:]))
    return audio


def trim(audio, floor_db=-36, pad_ms=20):
    level = np.abs(audio)
    loud = np.where(level > 10 ** (floor_db / 20) * max(level.max(), 1e-9))[0]
    if not len(loud):
        return audio
    pad = int(RATE * pad_ms / 1000)
    return audio[max(0, loud[0] - pad):loud[-1] + pad]


def even(audio, rms_db=-17, peak_db=-1):
    """The same level for every line, never clipping."""
    rms = np.sqrt(np.mean(audio ** 2)) or 1e-9
    audio = audio * (10 ** (rms_db / 20) / rms)
    peak = np.abs(audio).max() or 1e-9
    limit = 10 ** (peak_db / 20)
    if peak > limit:
        audio = np.tanh(audio / limit) * limit  # a soft limit, not a hard clip
    fade = int(RATE * 0.012)
    audio[:fade] *= np.linspace(0, 1, fade)
    audio[-fade:] *= np.linspace(1, 0, fade)
    return audio


def signature(line):
    keys = ('text', 'voice', 'pitch', 'speed', 'echo', 'drive', 'longestMs') + (('second', 'secondPitch') if line.get('second') else ()) + (('hall',) if line.get('hall') else ()) + (('phonemes',) if line.get('phonemes') else ())
    return 'pauses|' + '|'.join(str(line[k]) for k in keys)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--only', default='', help='only the lines whose id starts with one of these (comma-separated)')
    parser.add_argument('--lang', default='', help='pt or en')
    parser.add_argument('--force', action='store_true')
    args = parser.parse_args()

    lines = json.loads((CACHE / 'lines.json').read_text(encoding='utf8'))
    prefixes = tuple(p for p in args.only.split(',') if p) or ('',)
    lines = [l for l in lines if l['id'].startswith(prefixes) and (not args.lang or l['lang'] == args.lang)]
    done_path = CACHE / 'done.json'
    done = json.loads(done_path.read_text(encoding='utf8')) if done_path.exists() else {}
    made, report = {}, []

    import torch
    if not hasattr(torch.jit, 'script'):  # gone from recent torch; misaki's English front-end still decorates with it
        torch.jit.script = lambda fn=None, *a, **k: fn
    from kokoro import KModel, KPipeline
    model = KModel(repo_id='hexgrad/Kokoro-82M').eval()
    pipelines = {}

    def speak(text, voice, speed, code=None):
        code = code or LANG_CODE[voice[0]]
        if code not in pipelines:
            pipelines[code] = KPipeline(lang_code=code, repo_id='hexgrad/Kokoro-82M', model=model)
        parts = [audio.numpy() if hasattr(audio, 'numpy') else np.asarray(audio) for _, _, audio in pipelines[code](text, voice=voice.replace('+', ','), speed=speed) if audio is not None]
        return np.concatenate(parts) if parts else np.zeros(1)

    def grunt(line, speed):
        """A sound of pain: a word that is none, from its phonemes, roughened, with the breath leaving it."""
        voice, pitch, sounds = line['voice'], line['pitch'] or 0, line['phonemes']
        speak('a', voice, 1)  # (makes the pipeline of its language)
        pack = pipelines[LANG_CODE[voice[0]]].load_voice(voice.replace('+', ','))
        with torch.no_grad():
            audio = model(sounds, pack[len(sounds) - 1], min(1.3, max(0.7, speed / 2 ** (pitch / 12)))).numpy()
        audio = character(trim(audio, floor_db=-26), pitch, (line['echo'] or 0) * 0.5, 0.12 + (line['drive'] or 0))
        return audio * np.linspace(1, 0.35, len(audio))

    def one(line, speed):
        """Kokoro speaks at speed / ratio so that, moved in pitch, it lasts as the casting asks."""
        def said(text, voice, pitch, echo):
            base = speak(text, voice, min(2.0, max(0.5, speed / 2 ** (pitch / 12))))
            return character(breathe(trim(base), text), pitch, echo, line['drive'] or 0)
        if line.get('phonemes'):
            return grunt(line, speed)
        echo = line['echo'] or 0
        if not line.get('second'):
            if line.get('hall'):
                # A few words at a time, with the silence in which the hall is heard between them; the
                # name of the game is English in both languages, and said by the same voice
                pitch, parts = line['pitch'] or 0, []
                for words in re.split(r'(?<=[.?!,])\s+', line['text']):
                    name = words.startswith('NeverLucky')
                    base = speak('Never Lucky.' if name else words, line['voice'], min(2.0, max(0.5, speed / 2 ** (pitch / 12))), 'a' if name else None)
                    parts += [even(character(trim(base), pitch, echo, line['drive'] or 0)), np.zeros(int(RATE * 0.5))]
                return hall(np.concatenate(parts[:-1]), line['hall'])
            return said(line['text'], line['voice'], line['pitch'] or 0, echo)
        turns = [(line['voice'], line['pitch'] or 0), (line['second'], line['secondPitch'] or 0)]
        gap, parts = np.zeros(int(RATE * 0.22)), []
        for n, sentence in enumerate(re.split(r'(?<=[.?!])\s+', line['text'])):
            parts += [even(trim(said(sentence, *turns[n % 2], 0))), gap]
        return character(np.concatenate(parts[:-1]), 0, echo, 0)

    for lang in ('pt', 'en'):
        (OUT / lang).mkdir(parents=True, exist_ok=True)
    indexes = {lang: (json.loads((OUT / lang / 'index.json').read_text(encoding='utf8')) if (OUT / lang / 'index.json').exists() else {}) for lang in ('pt', 'en')}

    for n, line in enumerate(lines, 1):
        key = f"{line['lang']}:{line['id']}"
        if not args.force and done.get(key) == signature(line) and line['id'] in indexes[line['lang']]:
            continue
        speed = float(line['speed'] or 1)
        longest = line['longestMs'] / 1000 - 0.05
        for attempt in range(7):
            audio = even(trim(one(line, speed)))
            seconds = len(audio) / RATE
            if seconds <= longest:
                break
            speed *= 1.1
        cut = False
        if seconds > longest:
            # Still over after the fastest take: what runs over is the echo's tail; it fades at the limit
            end, fade = int(RATE * longest), int(RATE * 0.08)
            audio = audio[:end]
            audio[-fade:] *= np.linspace(1, 0, fade)
            seconds, cut = len(audio) / RATE, True
        data = audio.astype(np.float32)
        tmp = CACHE / f"take.{line['lang']}.mp3"
        sf.write(tmp, data, RATE, format='MP3')
        raw = tmp.read_bytes()
        name = f"{line['id']}.{hashlib.sha1(raw).hexdigest()[:8]}.mp3"
        folder = OUT / line['lang']
        for old in folder.glob(f"{line['id']}.*.mp3"):
            if old.name != name:
                old.unlink()
        (folder / name).write_bytes(raw)
        indexes[line['lang']][line['id']] = name
        made[key] = signature(line)
        fits = seconds <= longest + 0.05
        report.append({'id': line['id'], 'lang': line['lang'], 'text': line['text'], 'seconds': round(seconds, 2), 'longest': line['longestMs'] / 1000, 'fits': fits, 'tries': attempt + 1, 'cut': cut})
        print(f"[{n}/{len(lines)}] {key} {seconds:.2f}s{' (tail cut)' if cut else ''}{'' if fits else ' TOO LONG'} {line['text']}", flush=True)
        # Saved after each line: a stop halfway loses nothing
        (folder / 'index.json').write_text(json.dumps(dict(sorted(indexes[line['lang']].items())), indent=1), encoding='utf8')
        if done_path.exists():
            done = json.loads(done_path.read_text(encoding='utf8'))  # with what the other language has made meanwhile
        done_path.write_text(json.dumps({**done, **made}, indent=1), encoding='utf8')

    (CACHE / f'report{args.lang}.json').write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding='utf8')
    long = [r for r in report if not r['fits']]
    print(f"{len(report)} made, {len(long)} too long")
    return 1 if long else 0


if __name__ == '__main__':
    sys.exit(main())
