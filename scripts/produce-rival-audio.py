"""Render Redshift Duel, Breakwing's original 32-bar rival loop.
Offline authoring only. Requires Python, NumPy, SciPy and ffmpeg.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sawtooth

rate, bpm = 44100, 160
step = 60 / bpm / 4
length = round(32 * 16 * step * rate)
drums, music, lead = [np.zeros((length, 2)) for _ in range(3)]
rng = np.random.default_rng(817)
tau = 2 * np.pi


def time(seconds):
    return np.arange(round(rate * seconds)) / rate


def tone(x, hz, kind='lowpass'):
    return sosfilt(butter(2, hz, kind, fs=rate, output='sos'), x, axis=0)


def put(bus, tick, sample, pan=0):
    start = round(tick * step * rate) % length
    stereo = sample[:, None] * np.sqrt([1 - pan, 1 + pan])
    n = min(length - start, len(sample))
    bus[start:start+n] += stereo[:n]
    bus[:len(sample)-n] += stereo[n:]


def noise(t):
    return rng.normal(size=t.shape)


def note(tick, midi, beats, level, voice, pan=0):
    tail = .28 if voice in ('horn', 'lead') else .058
    t = time(step * beats + tail)
    hz = 440 * 2 ** ((midi - 69) / 12)
    phase = tau * hz * t
    env = np.exp(-6 * np.maximum(t - beats * step, 0) / tail)
    if voice == 'bass':
        # Distorted reese upper voice above a centered, clean sub.
        a = sawtooth(phase * 1.006) + sawtooth(phase * 1.994)
        x = .78 * np.sin(phase) + .45 * tone(np.tanh(a * 2.7), 620)
        env *= .58 + .42 * np.exp(-t * 28)
    elif voice == 'pluck':
        x = np.sin(phase + 2 * np.sin(phase * 2) * np.exp(-t * 25))
        env *= np.exp(-10 * t)
    else:
        solo = voice == 'lead'
        phase += .65 * np.sin(tau * 5.7 * t) * np.minimum(t * 3, 1) if solo else 0
        x = sum(sawtooth(phase * d + rng.random()) for d in (.992, .997, 1, 1.004, 1.008)) / 4
        x += .36 * np.sin(phase / 2) + .26 * np.sin(phase)
        x = tone(np.tanh(1.7*x), 3400 if solo else 1500)
        env *= .62 + .38 * np.exp(-t * 8)
    env *= np.minimum(t / (.017 if voice == 'horn' else .004), 1)
    put(lead if voice in ('lead','pluck') else music, tick, x * env * level, pan)


t = time(.37)
kick = np.sin(tau * (49*t + 4.8*(1 - np.exp(-t*39)))) * np.exp(-t*12)
kick = np.tanh(1.9*kick) + tone(noise(t), 4000) * np.exp(-t*180) * .55
t = time(.35)
snare = np.sin(tau * (182*t + .59*(1-np.exp(-70*t)))) * np.exp(-21*t)
snare += .73 * tone(noise(t), [1200, 9200], 'bandpass') * np.exp(-t*15)
roots = [38, 34, 29, 36, 38, 34, 39, 33]
# D minor, with a chromatic Eb to A turnaround. Each answer resolves
# differently. The bridge drops the lead to make room for the drums.
melody = [
    [(0,74,3),(3,77,2),(6,81,4),(11,79,2),(14,77,2)],
    [(0,74,5),(6,72,2),(9,74,4),(14,69,2)],
    [(0,72,4),(4,77,3),(8,81,3),(11,84,3),(14,81,2)],
    [(0,79,6),(7,76,3),(10,72,3),(14,73,2)],
    [(0,74,2),(3,74,2),(6,81,4),(10,86,4),(14,84,2)],
    [(0,82,5),(6,81,2),(9,77,4),(13,74,2)],
    [(0,75,4),(6,79,3),(9,82,3),(12,79,3)],
    [(0,76,3),(3,73,3),(6,69,4),(11,73,2),(14,76,2)],
]
kicks = []
for bar in range(32):
    b, i = bar * 16, bar % 8
    root = roots[i]
    chord = [0, 3 if i in (0,4) else 4, 7]
    bridge = 16 <= bar < 20
    hits = [0,6,10] if bridge else ([0,3,6,8,11,14] if bar % 2 else [0,3,7,10,14])
    for j in hits:
        put(drums, b+j, kick * .85)
        kicks.append(b+j)
    for j in ([8] if bridge else [4,12]):
        put(drums, b+j, snare * .58)
    for j in range(0,16,2 if bridge else 1):
        t = time(.18)
        hat = tone(noise(t), 7600, 'highpass') * np.exp(-t * (27 if j%4==2 else 85))
        put(drums, b+j, hat * (.08 if j%2 else .135), -.34 if j%2 else .34)
    if i in (3,7):
        for k,j in enumerate([10,12,13,14,15,15.5]):
            put(drums,b+j,snare*(.12+.036*k),k*.21-.54)
    if bar % 4 == 0:
        t = time(2.1)
        put(drums,b,tone(noise(t), 5400, 'highpass') * .185*np.exp(-3*t), .38)
        put(drums,b-14,tone(noise(t), 3100, 'highpass') * .12 * (t/2.1)**4, -.47)
    for j in ([0,6,10] if bridge else [0,2,3,6,8,10,11,14]):
        note(b+j,root+(12 if j in (3,11) else 0), 2.8 if bridge else 1.28, .54, 'bass')
    for j in ([0,8] if bridge else [0,6,11]):
        for k,v in enumerate(chord):
            note(b+j,root+12+v, 6 if bridge else 2.1, .18, 'horn', k*.55-.55)
    for j,k in enumerate([0,2,1,2,0,1,2,1]):
        note(b+j*2, root+24+chord[k]+(12 if j==3 else 0), 1.7, .13, 'pluck', .56*(-1)**j)
    if not bridge:
        for j,midi,dur in melody[i]:
            note(b+j,midi,dur-.18,.34,'lead',.09)
            if 8 <= bar < 16 or bar >= 24:
                note(b+j,midi-12,dur-.25,.18,'lead',-.31)
            if bar >= 24 and dur >= 3:
                note(b+j,midi+7,dur-.4,.10,'horn',.44)

# Circular delays and ambience keep tails intact across the loop boundary.
for j in (3,6,9):
    music += np.roll(lead[:,::-1] if j%2 else lead, round(j*rate*step), axis=0) * .32**(j/3)
music += lead
for j in (.049,.087,.119,.153,.217):
    music += np.roll(music[:,::-1],round(rate*j),axis=0)*.061
duck = np.ones(length)
for tick in kicks:
    start = round(rate * step * tick)
    t = time(.155)
    duck[start:start+len(t)] = np.minimum(duck[start:start+len(t)], 1-.54*np.exp(-t*19))
mix = music * duck[:,None] + drums
mix = tone(np.tile(mix,(2,1)), 32, 'highpass')[-length:]
master = .55 * np.tanh(mix * .97)
output = Path(__file__).resolve().parents[1] / 'public/audio/mesiah/redshift-duel.ogg'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-',
                '-c:a','libvorbis','-q:a','3','-metadata','title=Redshift Duel',str(output)],
               input=master.astype('<f4').tobytes(),check=True)
