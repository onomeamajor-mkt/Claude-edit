"""Bobblehead effect: enlarge the speaker's head on a transparent person cutout.

Input is an RGBA image, a folder of RGBA PNG frames, or a cutout video with alpha
(.webm / .mov from `hyperframes remove-background`). Output matches the input kind:
.png, a folder, or .webm (VP9 + alpha) / .mov (ProRes 4444).

usage: python3 bighead.py IN OUT [--scale 1.5] [--smooth 0.25] [--model PATH]
"""
import argparse, glob, os, shutil, subprocess, sys, tempfile
import cv2, numpy as np

DEFAULT_MODEL = os.path.expanduser("~/.cache/video-models/face_detection_yunet_2023mar.onnx")


def head_params(det, img):
    h, w = img.shape[:2]
    det.setInputSize((w, h))
    _, faces = det.detect(np.ascontiguousarray(img[:, :, :3]))
    if faces is None:
        return None
    # the subject: confidence weighted by size, so a small background face or a large
    # low-confidence false hit (hair, a poster) does not win
    score = faces[:, -1] * np.sqrt(faces[:, 2] * faces[:, 3])
    return faces[np.argmax(score)][:4].astype(np.float64)


def enlarge(img, box, scale):
    h, w = img.shape[:2]
    x, y, fw, fh = box
    x0, x1 = int(max(0, x - 0.45 * fw)), int(min(w, x + 1.45 * fw))
    y0, y1 = int(max(0, y - 0.75 * fh)), int(min(h, y + 1.35 * fh))
    head = img[y0:y1, x0:x1].copy()
    hh, hw = head.shape[:2]
    if hh < 4 or hw < 4:
        return img
    # soft oval around hair + face + chin so collar and shoulders stay behind
    m = np.zeros((hh, hw), np.float32)
    centre = (int(x + fw / 2) - x0, int(y + 0.28 * fh) - y0)
    cv2.ellipse(m, centre, (int(0.8 * fw), int(0.98 * fh)), 0, 0, 360, 1.0, -1)
    k = int(0.12 * fw) | 1
    m = cv2.GaussianBlur(m, (k, k), 0)
    head[:, :, 3] = (head[:, :, 3].astype(np.float32) * m).astype(np.uint8)

    big = cv2.resize(head, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    bh, bw = big.shape[:2]
    nx0, ny0 = int(x + fw / 2) - bw // 2, y1 - bh  # neck stays anchored on the body

    pad = max(bh, bw)
    canvas = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8)
    canvas[pad:pad + h, pad:pad + w] = img
    X, Y = nx0 + pad, ny0 + pad
    roi = canvas[Y:Y + bh, X:X + bw].astype(np.float32)
    a = big[:, :, 3:4].astype(np.float32) / 255
    roi[:, :, :3] = big[:, :, :3] * a + roi[:, :, :3] * (1 - a)
    roi[:, :, 3:4] = np.maximum(roi[:, :, 3:4], big[:, :, 3:4])
    canvas[Y:Y + bh, X:X + bw] = roi.astype(np.uint8)
    return canvas[pad:pad + h, pad:pad + w]


def run_frames(paths, out_dir, scale, smooth, det):
    os.makedirs(out_dir, exist_ok=True)
    box, misses = None, 0
    for p in paths:
        img = cv2.imread(p, cv2.IMREAD_UNCHANGED)
        if img.ndim == 2 or img.shape[2] != 4:
            sys.exit(f"{p} has no alpha channel: run hyperframes remove-background first")
        found = head_params(det, img)
        if found is not None:
            box = found if box is None else box + smooth * (found - box)  # EMA: no jitter
        else:
            misses += 1
        out = enlarge(img, box, scale) if box is not None else img
        cv2.imwrite(os.path.join(out_dir, os.path.basename(p)), out)
    return misses


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("dst")
    ap.add_argument("--scale", type=float, default=1.5)
    ap.add_argument("--smooth", type=float, default=0.25, help="0-1, lower = steadier head")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    a = ap.parse_args()
    if not os.path.exists(a.model):
        sys.exit(f"face model missing: {a.model}")
    det = cv2.FaceDetectorYN.create(a.model, "", (320, 320), 0.6)

    if os.path.isdir(a.src):
        paths = sorted(glob.glob(os.path.join(a.src, "*.png")))
        misses = run_frames(paths, a.dst, a.scale, a.smooth, det)
    elif a.src.lower().endswith((".png", ".webp")):
        tmp = tempfile.mkdtemp()
        misses = run_frames([a.src], tmp, a.scale, 1.0, det)
        shutil.move(os.path.join(tmp, os.path.basename(a.src)), a.dst)
        paths = [a.src]
    else:  # cutout video with alpha
        tmp = tempfile.mkdtemp()
        fps = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                                       "stream=r_frame_rate", "-of", "csv=p=0", a.src], text=True).strip()
        dec = ["-c:v", "libvpx-vp9"] if a.src.lower().endswith(".webm") else []
        os.makedirs(f"{tmp}/in")
        subprocess.run(["ffmpeg", "-v", "error", *dec, "-i", a.src, "-pix_fmt", "rgba",
                        f"{tmp}/in/%06d.png"], check=True)
        paths = sorted(glob.glob(f"{tmp}/in/*.png"))
        misses = run_frames(paths, f"{tmp}/out", a.scale, a.smooth, det)
        if a.dst.lower().endswith(".mov"):
            enc = ["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le"]
        else:
            enc = ["-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "24", "-row-mt", "1"]
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", fps, "-i", f"{tmp}/out/%06d.png",
                        *enc, a.dst], check=True)
        shutil.rmtree(tmp)
    print(f"{len(paths)} frame(s), head x{a.scale}, face missed on {misses} -> {a.dst}")


if __name__ == "__main__":
    main()
