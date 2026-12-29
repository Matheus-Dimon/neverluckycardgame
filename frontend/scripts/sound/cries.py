"""Makes the grunts units fall with (public/sfx/grunt-*, creak-iron-*, creak-stone-*) and says, in
cries.json, where each one comes from and what was done to it (build.mjs puts it in LICENSES.md).

    python scripts/sound/cries.py <folder with the packs> [--only family] [--out <another folder>]
    npm run sounds -- --events        afterwards: the manifest and the licences

Every take is a recording published as CC0 1.0 by who made it; only the packs below may be used, each
unzipped in a folder with its key as name. They are not in the repository. Nobody is imitated, and no
voice was made by a model: what changes a throat into another is tape speed, an equaliser and breath.

What is done to a take is what its line says, always in the same order:
  cut (s), speed (one number, or from .. to: as on a tape, so the pitch and the size of the throat go
  together), body (Hz, dB, width: where the throat rings), growl (Hz, depth: the flutter of a big one),
  air (how much breath leaves after it), last (s, how long at most), room (how much stone round it).
Then all come out equally loud. The same takes come out every time (the noise is seeded).
"""
import argparse
import json
import zlib
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, resample_poly, sosfilt

from analyse import RATE, loudness

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'public' / 'sfx'
FILE_RATE = 24000  # a throat has nothing above 12 kHz worth its bytes
LOUD = -15.0  # LUFS, the loudest 400 ms of the file (mono)
CEILING = 0.84  # a little under -1.5 dBFS: the encoders overshoot

OGA = 'https://opengameart.org/content/'
PACKS = {  # each page says CC0 and nothing else (read on 2026-12-28 and 29)
    'emopreben': ('Pain sounds by EmoPreben', 'EmoPreben', OGA + 'pain-sounds-by-emopreben'),
    'exewin': ('Death sounds', 'Exewin', OGA + 'death-sounds-0'),
    'aharabada': ('Man hurt sounds', 'Aharabada', OGA + 'man-hurt-sounds'),
    'wolfwoot': ('Voice Clip Pack - Male Adventurer RPG', 'wolfwoot', OGA + 'voice-clip-pack-male-adventurer-rpg'),
    'aura': ('Female Hurt Grunts & Groans', 'Nocturnal_Vanguard', OGA + 'female-hurt-grunts-groans'),
    'cicifyre': ('Female RPG Voice Starter Pack', 'cicifyre', OGA + 'female-rpg-voice-starter-pack'),
    'rub1': ('80 CC0 creature SFX', 'rubberduck', OGA + '80-cc0-creature-sfx'),
    'rub2': ('80 CC0 creture SFX #2', 'rubberduck', OGA + '80-cc0-creture-sfx-2'),
    'zombies': ('Zombies Sound Pack', 'artisticdude', OGA + 'zombies-sound-pack'),
    'goblins': ('Goblins Sound Pack', 'artisticdude', OGA + 'goblins-sound-pack'),
    'undead': ('Undead Moans', 'AntumDeluge', OGA + 'undead-moans'),
    'darsycho-z': ('Zombie moans', 'Darsycho', OGA + 'zombie-moans'),
    'darsycho-t': ('Big scary troll sounds', 'Darsycho', OGA + 'big-scary-troll-sounds'),
    'rub-metal': ('100 CC0 metal and wood SFX', 'rubberduck', OGA + '100-cc0-metal-and-wood-sfx'),
    'rub-break': ('75 CC0 breaking / falling / hit SFX', 'rubberduck', OGA + '75-cc0-breaking-falling-hit-sfx'),
}


def take(source, cut=None, speed=1.0, body=(), growl=None, air=0.0, last=None, room=0.12, low=None, high=70, drive=0.0, gain=0.0):
    return {'source': source, 'cut': cut, 'speed': speed if isinstance(speed, tuple) else (speed, speed), 'body': body, 'growl': growl,
            'air': air, 'last': last, 'room': room, 'low': low, 'high': high, 'drive': drive, 'gain': gain}


# Three takes of each, of different recordings: no two kinds share one
FAMILIES = {
    # Low, held in, the mouth nearly shut; then the breath that is left
    'grunt-warrior': [
        take('exewin/exewinDeathSoundsPack/4.ogg', speed=(1, .9), body=((420, 4, .9), (900, 2, .8)), air=.35, last=.72, low=3000),
        take('emopreben/Painsounds v2 - Track 3 - Huuurh.ogg', speed=(.86, .72), body=((420, 4, .9), (900, 2, .8)), air=.3, last=.75, low=3200),
        take('emopreben/Painsounds v2 - Track 6 - hyyrdhh.ogg', speed=(.7, .6), body=((420, 4, .9), (900, 2, .8)), air=.3, last=.75, low=3200),
    ],
    'grunt-warrior-woman': [
        take('aura/female_hurt_grunts_groans_1.ogg', cut=(7.32, 8.10), speed=(.92, .84), body=((520, 4, .9), (1150, 2, .8)), air=.3, last=.72, low=4200),
        take('rub2/human_07.ogg', speed=(.9, .78), body=((520, 4, .9), (1150, 2, .8)), air=.3, low=4200),
        take('aura/female_hurt_grunts_groans_1.ogg', cut=(11.67, 12.56), speed=(.86, .8), body=((520, 4, .9), (1150, 2, .8)), air=.3, last=.75, low=4200),
    ],
    # Short and dry: no tail, hardly any room
    'grunt-archer': [
        take('aharabada/ManHurt.ogg', cut=(3.56, 4.01), speed=(1, .94), body=((600, 3, .9), (1250, 2, .8)), last=.42, room=.05),
        take('exewin/exewinDeathSoundsPack/3.ogg', speed=(1, .92), body=((600, 3, .9), (1250, 2, .8)), last=.42, room=.05),
        take('emopreben/Painsounds v2 - Track 1 - Arrrch.ogg', speed=(1.12, 1), body=((600, 3, .9), (1250, 2, .8)), last=.42, room=.05),
    ],
    'grunt-archer-woman': [
        take('cicifyre/RPG Voice Starter Pack/Type 2/damaged1.wav', speed=(1, .92), body=((640, 3, .9), (1280, 2, .8)), last=.42, room=.05),
        take('cicifyre/RPG Voice Starter Pack/Type 2/damaged2.wav', speed=(1, .92), body=((640, 3, .9), (1280, 2, .8)), last=.42, room=.05),
        take('rub2/human_05.ogg', speed=(1.04, .92), body=((640, 3, .9), (1280, 2, .8)), last=.42, room=.05),
    ],
    # The breath leaves them, with little voice in it
    'grunt-cleric': [
        take('exewin/exewinDeathSoundsPack/6.ogg', speed=(1, .9), body=((560, 3, 1), (1250, 2, .9)), air=.7, last=.85, room=.2),
        take('rub1/hurt_04.ogg', speed=(.72, .6), body=((560, 3, 1), (1250, 2, .9)), air=.8, last=.85, room=.2),
        take('darsycho-z/darsycho__zombie-moans_0.ogg', cut=(14.79, 15.73), speed=(1.05, .92), body=((560, 3, 1), (1250, 2, .9)), air=.7, last=.85, room=.2),
    ],
    'grunt-cleric-woman': [
        take('rub2/human_06.ogg', speed=(.96, .82), body=((720, 3, 1), (1450, 2, .9)), air=.6, last=.75, room=.2),
        take('rub2/human_08.ogg', speed=(1.1, .92), body=((720, 3, 1), (1450, 2, .9)), air=.6, last=.75, room=.2),
        take('rub2/human_04.ogg', speed=(.96, .8), body=((720, 3, 1), (1450, 2, .9)), air=.6, last=.75, room=.2),
    ],
    # Bright, and falling
    'grunt-mage': [
        take('exewin/exewinDeathSoundsPack/9.ogg', speed=(1.12, .86), body=((800, 3, .9), (1650, 3, .8)), air=.3, last=.8, room=.18),
        take('exewin/exewinDeathSoundsPack/11.ogg', speed=(1.08, .84), body=((800, 3, .9), (1650, 3, .8)), air=.3, last=.8, room=.18),
        take('wolfwoot/RPG Male Adventurer/hurt2.wav', speed=(1.02, .72), body=((800, 3, .9), (1650, 3, .8)), air=.3, last=.8, room=.18),
    ],
    'grunt-mage-woman': [
        take('rub2/human_03.ogg', speed=(1.1, .78), body=((840, 3, .9), (1700, 3, .8)), air=.3, last=.8, room=.18),
        take('aura/female_hurt_grunts_groans_1.ogg', cut=(.43, 1.14), speed=(1.02, .78), body=((840, 3, .9), (1700, 3, .8)), air=.3, last=.8, room=.18),
        take('rub2/human_02.ogg', speed=(1.08, .76), body=((840, 3, .9), (1700, 3, .8)), air=.3, last=.8, room=.18),
    ],
    # A moan with more air than voice, that shakes
    'grunt-undead': [
        take('undead/undead-4.ogg', cut=(.08, 1.51), speed=(1.1, .9), body=((300, 3, 1), (640, 4, .9)), growl=(14, .3), air=.5, last=.95, room=.3, low=3600),
        take('zombies/zombies/zombie-23.wav', speed=(.9, .74), body=((300, 3, 1), (640, 4, .9)), growl=(14, .3), air=.5, last=.95, room=.3, low=3600),
        take('zombies/zombies/zombie-4.wav', speed=(.92, .76), body=((300, 3, 1), (640, 4, .9)), growl=(14, .3), air=.5, last=.95, room=.3, low=3600),
    ],
    'grunt-undead-woman': [
        take('undead/undead-2.ogg', speed=(1.1, .82), body=((420, 3, 1), (900, 3, .9)), growl=(11, .3), air=.6, last=.95, room=.34, low=4200),
        take('aura/female_hurt_grunts_groans_1.ogg', cut=(4.93, 6.11), speed=(.86, .66), body=((420, 3, 1), (900, 3, .9)), growl=(11, .3), air=.6, last=.95, room=.34, low=4200),
        take('undead/undead-3.ogg', cut=(.07, 1.91), speed=(1.24, 1), body=((420, 3, 1), (900, 3, .9)), growl=(11, .3), air=.6, last=.95, room=.34, low=4200),
    ],
    # A growl from a big chest
    'grunt-brute': [
        take('rub2/monster_09.ogg', speed=(.72, .52), body=((130, 3, 1), (260, 4, .9), (520, 3, .8)), growl=(26, .4), air=.2, last=.9, high=45, low=3200, room=.16),
        take('darsycho-t/troll-roars_0.ogg', cut=(7.05, 8.74), speed=(1.06, .84), body=((130, 3, 1), (260, 4, .9), (520, 3, .8)), growl=(26, .25), last=.95, high=45, low=3200, room=.16),
        take('darsycho-t/scrapped-troll-sounds.ogg', cut=(4.08, 5.39), speed=(.92, .72), body=((130, 3, 1), (260, 4, .9), (520, 3, .8)), growl=(26, .3), last=.95, high=45, low=3200, room=.16),
    ],
    # A snarl that breaks off
    'grunt-beast': [
        take('rub1/roar_02.ogg', speed=(1, .8), body=((340, 3, .9),), last=.75),
        take('rub1/grunt_01.ogg', speed=(1, .8), body=((340, 3, .9),), last=.75),
        take('rub2/roar_04.ogg', speed=(1, .8), body=((340, 3, .9),), last=.75),
    ],
    'grunt-beast-shrill': [
        take('rub1/monster_01.ogg', speed=(1, .8), last=.7),
        take('rub2/die_01.ogg', speed=(1.05, .8), last=.7),
        take('rub2/die_04.ogg', speed=(1.05, .8), last=.7),
    ],
    'grunt-goblin': [
        take('goblins/goblins/goblin-15.wav', speed=(1, .86), last=.6, room=.08),
        take('goblins/goblins/goblin-9.wav', speed=(1, .84), last=.6, room=.08),
        take('rub2/die_03.ogg', speed=(1.15, .94), last=.6, room=.08),
    ],
    # Small, quick and mild: the young ones only lose their breath
    'grunt-kid': [
        take('wolfwoot/RPG Male Adventurer/hurt3.wav', speed=(1.12, 1.04), body=((900, 2, .9),), last=.36, room=.08, gain=-1.5),
        take('wolfwoot/RPG Male Adventurer/hurt6.wav', speed=(1.12, 1.04), body=((900, 2, .9),), last=.36, room=.08, gain=-1.5),
        take('wolfwoot/RPG Male Adventurer/hurt0.wav', speed=(1.1, 1.02), body=((900, 2, .9),), last=.36, room=.08, gain=-1.5),
    ],
    # No throat: what holds them up gives way
    'creak-iron': [
        take('rub-metal/metal_sheet_03.ogg', speed=(.6, .46), last=.95, high=60, low=2600, room=.2),
        take('rub-metal/metal_sheet_06.ogg', speed=(.6, .46), last=.95, high=60, low=2600, room=.2),
        take('rub-metal/misc_03.ogg', speed=(.6, .44), last=.95, high=60, low=2600, room=.2),
    ],
    'creak-stone': [
        take('rub-break/bfh1_rock_breaking_02.ogg', speed=(.8, .62), last=.95, high=50, low=4200, room=.2),
        take('rub-break/bfh1_rock_falling_01.ogg', speed=(.8, .62), last=.95, high=50, low=4200, room=.2),
        take('rub-break/bfh1_rock_falling_03.ogg', speed=(.8, .62), last=.95, high=50, low=4200, room=.2),
    ],
}


# ── What can be done to a recording ──────────────────────────

def tape(x, first, last):
    """Played faster or slower, from one speed to another."""
    fine = resample_poly(x, 4, 1)
    speed = first * (last / first) ** (np.arange(len(fine)) / len(fine))
    when = np.cumsum(1 / speed) / 4
    return np.interp(np.arange(int(when[-1])), when, fine)


def peak(x, freq, db, width):
    """An equaliser's bell (Audio EQ Cookbook): width in octaves."""
    a, w = 10 ** (db / 40), 2 * np.pi * freq / RATE
    alpha = np.sin(w) * np.sinh(np.log(2) / 2 * width * w / np.sin(w))
    return lfilter([1 + alpha * a, -2 * np.cos(w), 1 - alpha * a], [1 + alpha / a, -2 * np.cos(w), 1 - alpha / a], x)


def envelope(x, seconds=0.03):
    size = int(seconds * RATE)
    return np.sqrt(np.convolve(x ** 2, np.ones(size) / size, 'same'))


def breath(x, much, body, rng):
    """Air that goes on leaving as the voice gives out, coloured by the same throat."""
    n = len(x) + int(0.22 * RATE)
    noise = rng.standard_normal(n)
    noise = sosfilt(butter(2, [380, 5200], 'band', fs=RATE, output='sos'), noise)
    for freq, _, width in body:
        noise = peak(noise, freq * 1.6, 7, width)
    env = np.concatenate([envelope(x, 0.05), np.zeros(n - len(x))])
    top = int(np.argmax(env))
    t = np.arange(n) / n
    # It grows under the voice and outlives it
    shape = np.clip((t - top / n * 0.5) / 0.28, 0, 1) * (1 - np.clip((t - 0.55) / 0.45, 0, 1)) ** 1.6
    noise *= shape / (np.sqrt((noise ** 2).mean()) + 1e-9)
    out = np.concatenate([x, np.zeros(n - len(x))])
    return out + noise * much * env.max() * 0.5


def stone(x, much, rng, seconds=0.38):
    """A small room of stone: a few early walls and a dark tail."""
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    tail = rng.standard_normal(n) * np.exp(-6.9 * t / seconds)
    tail = sosfilt(butter(1, [180, 2600], 'band', fs=RATE, output='sos'), tail)
    tail[: int(0.011 * RATE)] = 0
    for ms, level in ((13, 5), (19, -4), (29, 3)):
        tail[int(ms * RATE / 1000)] += level
    tail /= np.sqrt((tail ** 2).sum())
    wet = np.convolve(x, tail)[: len(x) + int(0.2 * RATE)]
    out = np.concatenate([x, np.zeros(len(wet) - len(x))])
    return out + wet * much


def trimmed(x, floor=0.02):
    on = np.flatnonzero(envelope(x, 0.004) > np.abs(x).max() * floor)
    return x[max(0, on[0] - int(0.003 * RATE)): on[-1] + int(0.02 * RATE)]


def evened(x, target):
    """As loud as the others, its highest peaks rounded rather than cut."""
    for _ in range(6):
        x = x * 10 ** ((target - loudness(x[:, None])) / 20)
        x = np.where(np.abs(x) > CEILING * 0.7, np.sign(x) * (CEILING * 0.7 + CEILING * 0.3 * np.tanh((np.abs(x) - CEILING * 0.7) / (CEILING * 0.3))), x)
    return x


def made(name, how, packs):
    pack, file = how['source'].split('/', 1)
    data, rate = sf.read(packs / pack / file, always_2d=True)
    x = data.mean(axis=1)
    x = resample_poly(x, RATE, rate) if rate != RATE else x
    if how['cut']:
        x = x[int(how['cut'][0] * RATE): int(how['cut'][1] * RATE)]
    rng = np.random.default_rng(zlib.crc32(name.encode()))
    x = trimmed(x - x.mean())
    x = x / np.abs(x).max()
    x = tape(x, *how['speed'])
    x = sosfilt(butter(2, how['high'], 'high', fs=RATE, output='sos'), x)
    for freq, db, width in how['body']:
        x = peak(x, freq, db, width)
    if how['growl']:
        hz, depth = how['growl']
        t = np.arange(len(x)) / RATE
        sway = np.interp(np.arange(len(x)), np.arange(0, len(x) + 4800, 4800), rng.uniform(0.85, 1.15, len(x) // 4800 + 2))
        x = x * (1 - depth * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(hz * sway) / RATE - np.pi / 2 + 0 * t)))
    if how['drive']:
        x = np.tanh(x / np.abs(x).max() * how['drive']) / np.tanh(how['drive'])
    if how['last'] and len(x) > how['last'] * RATE:
        # It gives out; it is not cut
        n = int(how['last'] * RATE)
        x = x[:n] * np.cos(np.linspace(0, np.pi / 2, n) ** 3 / (np.pi / 2) ** 2) ** 1.2
    if how['air']:
        x = breath(x, how['air'], how['body'], rng)
    if how['low']:
        x = sosfilt(butter(2, how['low'], 'low', fs=RATE, output='sos'), x)
    if how['room']:
        x = stone(x, how['room'], rng)
    x = trimmed(x, 0.012)
    edge = int(0.003 * RATE)
    x[:edge] *= np.linspace(0, 1, edge)
    out = min(len(x) // 3, int(0.09 * RATE))
    x[-out:] *= np.linspace(1, 0, out) ** 1.5
    return evened(resample_poly(resample_poly(x, 1, 2), 2, 1), LOUD + how['gain'])


number = lambda value: f'{value:.2f}'.replace('.', ',')


def said(how):
    """What was done, in words, for the licence manifest."""
    out = []
    if how['cut']:
        out.append(f"trecho de {number(how['cut'][0])} a {number(how['cut'][1])} s")
    first, last = how['speed']
    if (first, last) != (1, 1):
        out.append(f'velocidade {number(first)}×' if first == last else f'velocidade de {number(first)} a {number(last)}×')
    if how['body']:
        out.append('realce em ' + ' e '.join(f'{freq} Hz' for freq, _, _ in how['body']))
    if how['growl']:
        out.append(f"tremor de {how['growl'][0]} Hz")
    if how['drive']:
        out.append('saturação leve')
    if how['air']:
        out.append('sopro somado')
    if how['last']:
        out.append(f"até {number(how['last'])} s")
    if how['room']:
        out.append('sala curta')
    return '; '.join([*out, 'mono, volume igualado'])


if __name__ == '__main__':
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument('packs', type=Path)
    ask.add_argument('--only')
    ask.add_argument('--out', type=Path, default=OUT)
    args = ask.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    listed, size = [], 0
    for family, takes in FAMILIES.items():
        for i, how in enumerate(takes):
            name = f'{family}-{i + 1:02d}'
            pack, file = how['source'].split('/', 1)
            title, author, page = PACKS[pack]
            listed.append({'name': name, 'pack': title, 'author': author, 'page': page, 'original': file, 'done': said(how)})
            if args.only and args.only != family:
                continue
            x = resample_poly(made(name, how, args.packs), FILE_RATE, RATE)
            sf.write(args.out / f'{name}.ogg', x, FILE_RATE, format='OGG', subtype='VORBIS', compression_level=0.85)
            sf.write(args.out / f'{name}.mp3', x, FILE_RATE, format='MP3', subtype='MPEG_LAYER_III', compression_level=0.75)
            bytes_ = [(args.out / f'{name}.{kind}').stat().st_size for kind in ('ogg', 'mp3')]
            size += sum(bytes_)
            print(f'{name:26} {len(x) / FILE_RATE:.2f} s  peak {20 * np.log10(np.abs(x).max()):.1f} dBFS  ogg {bytes_[0]} mp3 {bytes_[1]}')
    if args.out == OUT:
        (HERE / 'cries.json').write_text(json.dumps(listed, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(listed)} takes, {size / 1024:.0f} KB written')
