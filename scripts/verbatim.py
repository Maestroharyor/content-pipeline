"""Verbatim reading of speech: what was SAID, restarts and false starts included, with 20 ms word times.

Whisper is trained to write clean text, so it drops "so no, so nobody" to "so nobody" and "A T-, A TCP header" to one
"A TCP header", and its word times drift up to 0.6 s. Every repeat check built on whisper inherits that blind spot
(networking-one-tap review, 2026-12-05: ~20 repeats, a clipped word and breath-padded pauses heard by ear, none flagged).
A CTC acoustic model has no language model to tidy the text: greedy decoding prints each character where it is heard.
Spellings come out rough ("pollen" for "polling"), which is fine for finding the same sounds said twice.

Runs in the private venv assets/.cache/align-venv (torch + torchaudio 2.8, the same as align.py / echo.py):
  assets/.cache/align-venv/bin/python -I scripts/verbatim.py <wav> <spans.json>
spans.json = [[name, start_s, end_s], ...] in the wav's time. JSON on stdout:
  [[name, [[word, start_s, end_s], ...]], ...]
A word's start is its first character spike, its end its last spike + one frame; a breath or a click has no spike, so
it is never a word and never voice. Long spans are read in WIN-second windows that overlap by OVL seconds, each frame
taken from the window where it sits furthest from an edge.
"""
import json
import subprocess
import sys

import torch
from torchaudio.pipelines import WAV2VEC2_ASR_BASE_960H as BUNDLE

WIN, OVL = 20.0, 2.0


def decode(model, labels, wav, sr):
    with torch.inference_mode():
        em, _ = model(wav)
    ids = em[0].argmax(-1).tolist()
    hop = wav.shape[1] / sr / max(1, len(ids))
    return ids, hop


def words_of(ids, hop, labels, t0, lo, hi):
    """CTC greedy path → words, keeping only frames whose time lies in [lo, hi)."""
    out, cur, prev = [], None, 0
    for f, k in enumerate(ids):
        t = t0 + f * hop
        if k != prev and k != 0 and lo <= t < hi:
            ch = labels[k]
            if ch == "|":
                if cur:
                    out.append(cur)
                cur = None
            else:
                if cur is None:
                    cur = [ch.lower(), t, t + hop]
                else:
                    cur[0] += ch.lower()
                    cur[2] = t + hop
        elif k == prev and k not in (0, labels.index("|")) and cur is not None and lo <= t < hi:
            cur[2] = t + hop   # a character held over several frames
        prev = k
    if cur:
        out.append(cur)
    return out


def main(wav_path, spans_path):
    spans = json.load(open(spans_path))
    sr = BUNDLE.sample_rate
    model, labels = BUNDLE.get_model(), list(BUNDLE.get_labels())

    def clip(x, y):   # ffmpeg seeks, so a span of an hour-long raw never loads the whole file
        pcm = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{x:.3f}", "-t", f"{y - x:.3f}", "-i", wav_path, "-ac", "1",
                              "-ar", str(sr), "-f", "f32le", "-"], check=True, capture_output=True).stdout
        return torch.frombuffer(bytearray(pcm), dtype=torch.float32).unsqueeze(0)

    res = []
    for name, a, b in spans:
        a, b = max(0.0, float(a)), float(b)
        found, w0 = [], a
        while w0 < b:
            w1 = min(b, w0 + WIN)
            seg = clip(w0, w1)
            if seg.shape[1] < sr // 10:
                break
            ids, hop = decode(model, labels, seg, sr)
            # the frames this window owns: half the overlap in from each inner edge
            lo = a if w0 <= a else w0 + OVL / 2
            hi = b if w1 >= b else w1 - OVL / 2
            found += words_of(ids, hop, labels, w0, lo, hi)
            if w1 >= b:
                break
            w0 = w1 - OVL
        res.append([name, [[w, round(s, 3), round(e, 3)] for w, s, e in found]])
    json.dump(res, sys.stdout)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
