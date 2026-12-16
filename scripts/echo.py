# npm run rough-cut (match stage) calls this in assets/.cache/align-venv: for each pair of kept islands, does the
# opening of island A (its first 1.2 s) sound again at the start of island B? A restart repeats the same words in the
# same voice. Usage: python scripts/echo.py <raw16.wav> <pairs.json file> [locate] → JSON [[name, cost, end_s], ...] on stdout.
# locate: where the next take's opening words start inside the end of this take ("and one on 127.0.0. / 127.0.0.3":
# whisper put the repeated address 0.35 s early) → [[name, cost, start_s], ...].
# Lower cost = more alike (localhost: restarts 2.08-2.44, ordinary neighbours 2.42 and up).
# Does island A's audio reappear at the start of island B? Subsequence DTW of MFCCs (A whole, B's opening, start anchored
# at B's start, free end), cost per step, cepstral mean normalised per island.
import sys, json, numpy as np, torch, torchaudio
wav, pairs, mode = sys.argv[1], json.load(open(sys.argv[2])), (sys.argv[3] if len(sys.argv) > 3 else 'echo')
x, sr = torchaudio.load(wav); x = x.mean(0)
mf = torchaudio.transforms.MFCC(sample_rate=sr, n_mfcc=20, melkwargs={'n_fft': 400, 'hop_length': 160, 'n_mels': 40})
def feats(a, b):
    m = mf(x[int(a * sr):int(b * sr)]).numpy()[1:].T          # drop c0 (loudness)
    return (m - m.mean(0)) / (m.std(0) + 1e-6)
def dtw(A, B):
    n, m = len(A), len(B)
    C = np.sqrt(((A[:, None, :] - B[None, :, :]) ** 2).sum(-1))
    D = np.full((n + 1, m + 1), np.inf); D[0, 0] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            D[i, j] = C[i - 1, j - 1] + min(D[i - 1, j], D[i, j - 1], D[i - 1, j - 1])
    j = int(np.argmin(D[n, 1:] / (n + np.arange(1, m + 1)))) + 1
    return float(D[n, j] / (n + j)), j * 0.01
def locate(Q, R):
    # where does Q (the next take's opening) start inside R (the end of this take)? free start and end in R
    n, m = len(Q), len(R)
    C = np.sqrt(((Q[:, None, :] - R[None, :, :]) ** 2).sum(-1))
    D = np.full((n + 1, m + 1), np.inf); D[0, :] = 0
    S = np.zeros((n + 1, m + 1), dtype=int); S[0, :] = np.arange(m + 1)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            k = int(np.argmin((D[i - 1, j - 1], D[i - 1, j], D[i, j - 1])))
            D[i, j] = C[i - 1, j - 1] + (D[i - 1, j - 1], D[i - 1, j], D[i, j - 1])[k]
            S[i, j] = (S[i - 1, j - 1], S[i - 1, j], S[i, j - 1])[k]
    j = int(np.argmin(D[n, 1:] / n)) + 1
    return float(D[n, j] / n), S[n, j] * 0.01
out = []
for name, a0, a1, b0, b1 in pairs:
    if mode == 'locate':
        # pairs: [name, start, end of the stretch of this take to search, start, end of the next take's repeated words]
        Q = feats(b0, min(b1, b0 + 1.5)); R = feats(a0, a1)
        if len(Q) < 5 or len(R) < 5: out.append([name, None]); continue
        c, at = locate(Q, R); out.append([name, round(c, 3), round(a0 + at, 2)]); continue
    a1 = min(a1, a0 + 1.2); A = feats(a0, a1); B = feats(b0, min(b1, b0 + (a1 - a0) * 1.6 + 0.3))
    if len(A) < 5 or len(B) < 5: out.append([name, None]); continue
    c, end = dtw(A, B); out.append([name, round(c, 3), round(end, 2)])
print(json.dumps(out))
