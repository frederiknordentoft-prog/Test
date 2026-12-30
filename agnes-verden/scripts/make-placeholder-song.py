#!/usr/bin/env python3
"""Lille original spilledåse-melodi (eget værk), som ligger i public/musik/agnes.mp3, til den rigtige sang kommer."""
import numpy as np, subprocess, sys
SR, BPM = 44100, 92
b = 60 / BPM
def f(n): return 440 * 2 ** ((n - 69) / 12)
def pluck(n, d, v, bright=1.0):
    t = np.arange(int(SR * (d + 1.4))) / SR
    x = np.sin(2*np.pi*f(n)*t) * np.exp(-t*2.6) + .35*bright*np.sin(2*np.pi*f(n)*3.98*t)*np.exp(-t*11) + .2*np.sin(2*np.pi*f(n)*2*t)*np.exp(-t*4.5)
    return v * x * np.minimum(1, t / .004)
def pad(n, d, v):
    t = np.arange(int(SR * d)) / SR
    e = np.minimum(1, np.minimum(t / .5, (d - t) / .5))
    return v * e * sum(np.sin(2*np.pi*f(n)*(1+c)*t) for c in (-.0015, 0, .0015)) / 3
bars = [("C", [60, 64, 67]), ("Am", [57, 60, 64]), ("F", [53, 57, 60]), ("G", [55, 59, 62])] * 2 + [("F", [53, 57, 60]), ("C", [52, 55, 60]), ("Dm", [50, 57, 62]), ("G", [55, 59, 62]), ("F", [53, 57, 60]), ("G", [55, 59, 62]), ("C", [60, 64, 67]), ("C", [60, 64, 67])]
A = [(76, 1), (79, .5), (76, .5), (72, 1), (74, 1), (76, 1), (72, 1), (69, 2), (69, 1), (72, .5), (74, .5), (76, 1), (72, 1), (74, 3), (0, 1)]
B = [(76, 1), (79, .5), (76, .5), (72, 1), (74, 1), (76, 1), (79, 1), (81, 2), (81, 1), (79, .5), (76, .5), (77, 1), (76, 1), (74, 3), (0, 1)]
C = [(81, 1.5), (79, .5), (77, 1), (81, 1), (79, 1.5), (76, .5), (72, 2), (77, 1), (76, .5), (74, .5), (77, 1), (76, 1), (74, 1), (71, 1), (74, 1), (79, 1), (81, 1), (79, .5), (77, .5), (76, 1), (74, 1), (74, 1), (76, .5), (77, .5), (79, 1), (74, 1), (72, 4), (0, 4)]
total = len(bars) * 4 * b
buf = np.zeros((int(SR * total) + SR * 3, 2))
def put(x, at, pan=0.0):
    i = int(SR * at); buf[i:i+len(x), 0] += x * (1 - pan) * .7; buf[i:i+len(x), 1] += x * (1 + pan) * .7
for i, (_, ch) in enumerate(bars):
    t0 = i * 4 * b
    put(pluck(ch[0] - 12, 1, .24, .2), t0); put(pluck(ch[0] - 12 + 7, 1, .14, .2), t0 + 2 * b)
    for k, j in enumerate([0, 1, 2, 1, 2, 1, 2, 1]): put(pluck(ch[j] + 12, .4, .085 + .02 * (k == 0), .6), t0 + k * b / 2, -.35 if k % 2 else .35)
    for n in ch: put(pad(n, 4 * b, .035), t0)
t = 0
for n, d in A + B + C:
    if n: put(pluck(n, d, .3), t * b, .05)
    t += d
n = int(SR * total); buf[:len(buf) - n] += buf[n:]; buf = buf[:n]  # halen foldes ind foran, så sløjfen er sømløs
wet = np.zeros_like(buf)
for d, g in ((.029, .28), (.053, .22), (.089, .16), (.141, .11), (.223, .07)): wet += g * np.roll(buf, int(SR * d), 0)
buf = buf + wet; buf *= .8 / np.abs(buf).max()
p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-b:a", "128k", sys.argv[1]], input=buf.astype("f4").tobytes(), check=True)
print(round(total, 1), "s")
