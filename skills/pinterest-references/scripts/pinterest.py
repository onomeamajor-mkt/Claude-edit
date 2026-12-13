"""Download Pinterest pins, boards or profiles as visual references, with a moodboard and palette.

usage: python3 pinterest.py URL [URL ...] [--out refs/] [--max 40]
URL may be a pin (pinterest.com/pin/ID), a short link (pin.it/...), a board
(pinterest.com/USER/BOARD/) or a profile (pinterest.com/USER/). Uses Pinterest's public
oEmbed endpoint and RSS feeds only (no login, no scraping of search pages).
Writes OUT/NN_<pinid>.jpg, OUT/refs.json, OUT/moodboard.jpg and OUT/palette.png.
"""
import argparse, html, json, os, re, sys, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

import cv2, numpy as np

UA = {"User-Agent": "Mozilla/5.0 (reference-fetcher)"}
SIZES = ["736x", "474x", "236x"]


def get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.geturl(), r.read()


def canonical(url):
    url = url.strip()
    if not url.startswith("http"):
        url = "https://" + url
    host = urllib.parse.urlparse(url).netloc.lower()
    if host.endswith("pin.it"):
        url, _ = get(url)  # follow the short-link redirect
    p = urllib.parse.urlparse(url)
    path = re.sub(r"/+", "/", p.path)
    m = re.match(r"/pin/(\d+)", path)
    if m:  # shared links end in /sent/?invite_code=...&sender=...: keep only the pin id
        return f"https://www.pinterest.com/pin/{m.group(1)}/"
    return "https://www.pinterest.com" + (path if path.endswith("/") else path + "/")


def upsize(img_url):
    m = re.match(r"(https://i\.pinimg\.com/)[^/]+(/.+)", img_url)
    return [m.group(1) + s + m.group(2) for s in SIZES] if m else [img_url]


def pin_entry(pin_url):
    _, body = get("https://www.pinterest.com/oembed.json?url=" + urllib.parse.quote(pin_url, safe=""))
    d = json.loads(body)
    return dict(pin=pin_url, title=(d.get("title") or "").strip(), author=d.get("author_name"),
                image=d.get("thumbnail_url"))


def feed_entries(page_url, limit):
    parts = [x for x in urllib.parse.urlparse(page_url).path.split("/") if x]
    rss = (f"https://www.pinterest.com/{parts[0]}/feed.rss" if len(parts) == 1
           else f"https://www.pinterest.com/{parts[0]}/{parts[1]}.rss")
    _, body = get(rss)
    out = []
    for item in ET.fromstring(body).iter("item"):
        desc = html.unescape(item.findtext("description") or "")
        m = re.search(r'<img src="([^"]+)"', desc)
        if m:
            out.append(dict(pin=item.findtext("link"), title=(item.findtext("title") or "").strip()[:200],
                            author=parts[0], image=m.group(1)))
        if len(out) >= limit:
            break
    return out


def download(entry, path):
    for u in upsize(entry["image"]):
        try:
            _, data = get(u)
            img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
            if img is not None:
                open(path, "wb").write(data)
                entry.update(file=os.path.basename(path), image=u, size=f"{img.shape[1]}x{img.shape[0]}")
                return img
        except Exception:
            continue
    return None


def moodboard(imgs, path, width=1800, cols=5):
    colw = width // cols
    heights, cols_imgs = [0] * cols, [[] for _ in range(cols)]
    for im in imgs:
        t = cv2.resize(im, (colw - 8, int((colw - 8) * im.shape[0] / im.shape[1])))
        c = int(np.argmin(heights))
        cols_imgs[c].append(t); heights[c] += t.shape[0] + 8
    H = max(heights) + 8
    board = np.full((H, width, 3), 245, np.uint8)
    for c, col in enumerate(cols_imgs):
        y = 8
        for t in col:
            board[y:y + t.shape[0], c * colw + 4:c * colw + 4 + t.shape[1]] = t
            y += t.shape[0] + 8
    cv2.imwrite(path, board, [cv2.IMWRITE_JPEG_QUALITY, 88])


def palette(imgs, path, k=8):
    px = np.vstack([cv2.resize(im, (60, int(60 * im.shape[0] / im.shape[1]))).reshape(-1, 3) for im in imgs])
    px = np.float32(px)
    _, labels, centers = cv2.kmeans(px, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5),
                                    4, cv2.KMEANS_PP_CENTERS)
    counts = np.bincount(labels.flatten(), minlength=k)
    order = np.argsort(-counts)
    sw = np.zeros((160, 120 * k, 3), np.uint8)
    hexes = []
    for i, c in enumerate(order):
        b, g, r = [int(v) for v in centers[c]]
        hexes.append(dict(hex=f"#{r:02X}{g:02X}{b:02X}", share=round(counts[c] / counts.sum(), 3)))
        sw[:120, i * 120:(i + 1) * 120] = (b, g, r)
        cv2.putText(sw, hexes[-1]["hex"], (i * 120 + 8, 148), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 1)
    cv2.imwrite(path, sw)
    return hexes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("urls", nargs="+")
    ap.add_argument("--out", default="refs")
    ap.add_argument("--max", type=int, default=40, help="max pins per board or profile")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    entries = []
    for raw in a.urls:
        try:
            url = canonical(raw)
            entries += [pin_entry(url)] if "/pin/" in url else feed_entries(url, a.max)
        except Exception as e:
            print(f"SKIP {raw}: {e}", file=sys.stderr)

    imgs, seen = [], set()
    for e in entries:
        pid = (re.search(r"/pin/(\d+)", e.get("pin") or "") or [None, str(len(seen))])[1]
        if pid in seen or not e.get("image"):
            continue
        seen.add(pid)
        im = download(e, os.path.join(a.out, f"{len(imgs) + 1:02d}_{pid}.jpg"))
        if im is not None:
            imgs.append(im)
    saved = [e for e in entries if e.get("file")]
    result = dict(count=len(saved), pins=saved)
    if imgs:
        moodboard(imgs, os.path.join(a.out, "moodboard.jpg"))
        result["palette"] = palette(imgs, os.path.join(a.out, "palette.png"))
    json.dump(result, open(os.path.join(a.out, "refs.json"), "w"), indent=1, ensure_ascii=False)
    print(f"{len(saved)} reference image(s) -> {a.out}/  (moodboard.jpg, palette.png, refs.json)")
    if imgs:
        print("palette:", " ".join(p["hex"] for p in result["palette"]))


if __name__ == "__main__":
    main()
