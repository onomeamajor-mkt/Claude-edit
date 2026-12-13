"""Measure a rendered video for the anti-slop review.

usage: python3 review.py video.mp4 [--out DIR] [--voice voice.wav --music music.wav]
Writes DIR/report.json, DIR/sheet.jpg (one frame per shot with timestamps and the
platform safe-zone drawn) and DIR/shots/*.jpg (full-size frames), and prints a summary.
"""
import argparse, json, os, re, subprocess, sys

import cv2, numpy as np

FACE_MODEL = os.path.expanduser("~/.cache/video-models/face_detection_yunet_2023mar.onnx")
TARGET_LUFS, LUFS_TOL, MAX_TP = -14.0, 2.0, -1.0


def run(cmd):
    """Run an ffmpeg analysis command and return its log (ffmpeg writes stats to stderr)."""
    return subprocess.run(cmd, capture_output=True, text=True).stderr


def probe(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
                                   "format=duration:stream=codec_type,width,height,r_frame_rate",
                                   "-of", "json", path], text=True)
    d = json.loads(out)
    v = next(s for s in d["streams"] if s["codec_type"] == "video")
    num, den = v["r_frame_rate"].split("/")
    return float(d["format"]["duration"]), int(v["width"]), int(v["height"]), float(num) / float(den), \
        any(s["codec_type"] == "audio" for s in d["streams"])


def loudness(path):
    err = run(["ffmpeg", "-nostats", "-i", path, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"])
    tail = err[err.rfind("Summary:"):]
    i = re.search(r"I:\s+(-?[\d.]+) LUFS", tail)
    tp = re.search(r"Peak:\s+(-?[\d.]+) dBFS", tail)
    lra = re.search(r"LRA:\s+(-?[\d.]+) LU", tail)
    return (float(i.group(1)) if i else None, float(tp.group(1)) if tp else None,
            float(lra.group(1)) if lra else None)


def silences(path, min_len=0.8):
    err = run(["ffmpeg", "-nostats", "-i", path, "-vn", "-af", f"silencedetect=n=-40dB:d={min_len}",
               "-f", "null", "-"])
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    return [(round(s, 2), round(e, 2)) for s, e in zip(starts, ends)]


def shots(path, duration, thresh=0.3):
    err = run(["ffmpeg", "-nostats", "-i", path, "-vf", f"select='gt(scene,{thresh})',showinfo",
               "-an", "-f", "null", "-"])
    cuts = sorted(float(x) for x in re.findall(r"pts_time:([\d.]+)", err))
    bounds = [0.0] + [c for c in cuts if 0.2 < c < duration - 0.2] + [duration]
    return [(round(a, 2), round(b, 2)) for a, b in zip(bounds, bounds[1:]) if b - a > 0.05]


def motion_profile(path, duration):
    """Mean absolute frame difference per second (0-255): ~0 = frozen, very high = constant churn."""
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    prev, per_sec, buf, idx = None, [], [], 0
    while True:
        ok, f = cap.read()
        if not ok:
            break
        g = cv2.cvtColor(cv2.resize(f, (90, 160)), cv2.COLOR_BGR2GRAY).astype(np.int16)
        if prev is not None:
            buf.append(float(np.abs(g - prev).mean()))
        prev, idx = g, idx + 1
        if idx % int(round(fps)) == 0:
            per_sec.append(round(float(np.mean(buf)) if buf else 0.0, 2)); buf = []
    cap.release()
    return per_sec


def grab(path, t, dst):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.2f}", "-i", path, "-frames:v", "1", dst], check=True)
    return cv2.imread(dst)


def safe_zone(w, h):
    # Approximate area hidden by TikTok / Reels / Shorts UI on a vertical video
    return dict(top=int(0.07 * h), bottom=int(0.20 * h), right=int(0.13 * w), left=int(0.04 * w))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--out", default=None)
    ap.add_argument("--voice"); ap.add_argument("--music")
    ap.add_argument("--voice-gain", type=float, default=1.0, help="volume the voice plays at in the edit (e.g. data-volume)")
    ap.add_argument("--music-gain", type=float, default=1.0, help="volume the music plays at in the edit (e.g. data-volume 0.16)")
    a = ap.parse_args()
    out = a.out or os.path.splitext(a.video)[0] + "_review"
    os.makedirs(f"{out}/shots", exist_ok=True)

    dur, w, h, fps, has_audio = probe(a.video)
    vertical = h > w
    rep = dict(video=a.video, duration=round(dur, 2), size=f"{w}x{h}", fps=round(fps, 2), flags=[])
    F = rep["flags"].append

    if vertical and (w, h) != (1080, 1920):
        F(f"resolution {w}x{h}: deliver 1080x1920 for vertical platforms")

    if has_audio:
        i, tp, lra = loudness(a.video)
        rep.update(lufs=i, true_peak=tp, lra=lra)
        if i is not None and abs(i - TARGET_LUFS) > LUFS_TOL:
            F(f"loudness {i} LUFS: aim for {TARGET_LUFS} +-{LUFS_TOL} (ffmpeg loudnorm=I=-14:TP=-1:LRA=11)")
        if tp is not None and tp > MAX_TP:
            F(f"true peak {tp} dBFS above {MAX_TP}: clipping risk after platform encoding")
        sil = [s for s in silences(a.video) if s[0] > 0.3 and s[1] < dur - 0.3]
        rep["silences"] = sil
        for s, e in sil:
            F(f"dead air {s}-{e}s ({e - s:.1f}s of silence mid-video)")
    else:
        F("no audio track")

    if a.voice and a.music:
        import math
        vi, _, _ = loudness(a.voice); mi, _, _ = loudness(a.music)
        if vi is not None: vi = round(vi + 20 * math.log10(a.voice_gain), 1)
        if mi is not None: mi = round(mi + 20 * math.log10(a.music_gain), 1)
        rep.update(voice_lufs=vi, music_lufs=mi)
        if vi is not None and mi is not None and vi - mi < 12:
            F(f"music only {vi - mi:.1f} LU under the voice: duck it to 15-20 LU below")

    sh = shots(a.video, dur)
    rep["shots"] = sh
    lens = [b - s for s, b in sh]
    rep["cuts_per_minute"] = round((len(sh) - 1) / dur * 60, 1)
    rep["longest_shot"] = round(max(lens), 2) if lens else dur
    mp = motion_profile(a.video, dur)
    rep["motion_per_second"] = mp
    still = [k for k, m in enumerate(mp) if m < 0.4]
    runs, cur = [], []
    for k in still:
        if cur and k != cur[-1] + 1:
            runs.append(cur); cur = []
        cur.append(k)
    if cur:
        runs.append(cur)
    for r in runs:
        if len(r) >= 3:
            F(f"frozen picture {r[0]}-{r[-1] + 1}s (nothing moves for {len(r)}s)")
    busy = [k for k, m in enumerate(mp) if m > 18]
    if len(busy) > 0.4 * max(1, len(mp)):
        F(f"constant churn: heavy motion in {len(busy)}/{len(mp)} seconds - add holds and stillness")

    det = cv2.FaceDetectorYN.create(FACE_MODEL, "", (w, h), 0.7) if os.path.exists(FACE_MODEL) else None
    z = safe_zone(w, h)
    tiles, faces_report = [], []
    for k, (s, e) in enumerate(sh):
        t = s + min(0.6 * (e - s), max(0.1, (e - s) / 2))
        img = grab(a.video, t, f"{out}/shots/{k:03d}_{t:05.2f}s.jpg")
        if img is None:
            continue
        nf = 0
        if det is not None:
            _, f = det.detect(img)
            nf = 0 if f is None else len(f)
            for x, y, fw, fh in ([] if f is None else f[:, :4]):
                cv2.rectangle(img, (int(x), int(y)), (int(x + fw), int(y + fh)), (0, 255, 0), 3)
        faces_report.append(dict(t=round(t, 2), faces=nf))
        if vertical:
            ov = img.copy()
            cv2.rectangle(ov, (0, 0), (w, z["top"]), (0, 0, 255), -1)
            cv2.rectangle(ov, (0, h - z["bottom"]), (w, h), (0, 0, 255), -1)
            cv2.rectangle(ov, (w - z["right"], 0), (w, h), (0, 0, 255), -1)
            img = cv2.addWeighted(ov, 0.25, img, 0.75, 0)
        th = cv2.resize(img, (240, int(240 * h / w)))
        cv2.putText(th, f"{t:.1f}s", (6, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 0), 4)
        cv2.putText(th, f"{t:.1f}s", (6, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        tiles.append(th)
    rep["faces"] = faces_report
    if tiles:
        cols = 6
        while len(tiles) % cols:
            tiles.append(np.zeros_like(tiles[0]))
        rows = [np.hstack(tiles[r:r + cols]) for r in range(0, len(tiles), cols)]
        cv2.imwrite(f"{out}/sheet.jpg", np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 85])

    json.dump(rep, open(f"{out}/report.json", "w"), indent=1)
    print(f"{rep['size']} {rep['fps']}fps {rep['duration']}s | shots {len(sh)} "
          f"({rep['cuts_per_minute']}/min, longest {rep['longest_shot']}s) | "
          f"loudness {rep.get('lufs')} LUFS, peak {rep.get('true_peak')}")
    for f in rep["flags"]:
        print("FLAG:", f)
    print(f"sheet: {out}/sheet.jpg  report: {out}/report.json")


if __name__ == "__main__":
    main()
