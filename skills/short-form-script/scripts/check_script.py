"""Lint a short-form video script.

usage: python3 check_script.py script.txt [--wpm 190] [--max-seconds 45]
Bracketed notes like [BIG TEXT: ...] and **bold** marks are ignored for timing.
Exit code 1 if any problem is found.
"""
import argparse, re, sys

BANNED = [
    "game-changer", "game changer", "unlock", "elevate", "seamless", "leverage", "dive in", "dive into",
    "delve", "revolutioni", "cutting-edge", "cutting edge", "fast-paced world", "in today's",
    "next level", "the best part?", "here's the thing", "buckle up", "let that sink in", "journey",
    "harness", "supercharge", "effortless", "robust", "landscape", "empower", "imagine a world",
    "have you ever wondered", "let's talk about", "welcome back", "did you know", "it's not just",
    "in this video", "without further ado", "transformative", "unleash", "streamline",
]
CTA_HINTS = ["comment", "follow", "link", "subscribe", "sign up", "try it", "dm me", "save this",
             "share", "download", "join", "bio"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--wpm", type=float, default=190)
    ap.add_argument("--max-seconds", type=float, default=45)
    a = ap.parse_args()

    raw = open(a.path, encoding="utf-8").read()
    spoken = re.sub(r"\[[^\]]*\]", " ", raw).replace("**", "")
    words = re.findall(r"[A-Za-z0-9'$%,.-]+", spoken)
    words = [w for w in words if re.search(r"[A-Za-z0-9]", w)]
    n = len(words)
    secs = n / a.wpm * 60
    problems = []

    low = spoken.lower()
    for b in BANNED:
        if b in low:
            problems.append(f"filler/AI phrase: '{b}'")
    for s in re.split(r"(?<=[.!?])\s+|\n+", spoken):
        c = len(s.split())
        if c > 22:
            problems.append(f"long sentence ({c} words, hard to say in one breath): {s.strip()[:70]}...")
    if secs > a.max_seconds:
        problems.append(f"too long: {secs:.0f}s > {a.max_seconds:.0f}s, cut ~{n - int(a.max_seconds * a.wpm / 60)} words")
    tail = " ".join(words[-40:]).lower()
    if not any(re.search(r"\b" + re.escape(h) + r"\b", tail) for h in CTA_HINTS):
        problems.append("no clear call to action near the end")
    first = " ".join(words[:12]).lower()
    if any(first.startswith(x) for x in ("hey", "hi guys", "hello", "so,", "so ", "today")):
        problems.append(f"weak opening: '{' '.join(words[:6])}...' - lead with the hook")
    if "!" in raw and raw.count("!") > max(2, n // 40):
        problems.append(f"too many exclamation marks ({raw.count('!')})")

    print(f"words: {n} | ~{secs:.0f}s at {a.wpm:.0f} wpm (limit {a.max_seconds:.0f}s)")
    for p in problems:
        print("FLAG:", p)
    print("OK - no flags" if not problems else f"{len(problems)} flag(s)")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
