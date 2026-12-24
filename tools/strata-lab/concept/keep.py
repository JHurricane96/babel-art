#!/usr/bin/env python3
"""Keep an approved film in the owner's private store (HANDOVER.md, "Keeping finished films").

  python3 keep.py FILM.mp4 NAME "what is new in it"     put it there as NAME.mp4; if there is one, it becomes an older version of it
  python3 keep.py --list                                 what is there, with every version

The store keeps older versions by itself (Google's Object Versioning, the owner's choice, 2026-12-23), so nothing is deleted and NAME never changes: no date and no number in it.
Its name stands in ~/.strata-films, never in this repo, which is public. The network adds the key. Each version says what is new in it and which commit drew it (the one here, or CODE=...)."""
import base64, hashlib, json, os, subprocess, sys, tempfile, urllib.parse

STORE = open(os.path.expanduser("~/.strata-films")).read().strip()
AT = "https://storage.googleapis.com"

def ask(*args):
    r = subprocess.run(["curl", "-sS", "--max-time", "280", *args], capture_output=True, text=True)
    try: d = json.loads(r.stdout or "{}")
    except ValueError: sys.exit("no answer: " + (r.stdout + r.stderr)[:300].replace(STORE, "STORE"))
    return d

def look(name): return ask(f"{AT}/storage/v1/b/{STORE}/o/{urllib.parse.quote(name, safe='')}?fields=name,size,generation,md5Hash,metadata")

if sys.argv[1:] == ["--list"]:
    items = ask(f"{AT}/storage/v1/b/{STORE}/o?versions=true&fields=items(name,size,generation,timeCreated,timeDeleted,metadata)").get("items", [])
    for i in sorted(items, key=lambda i: (i["name"], i["timeCreated"])):
        print(i["name"].ljust(38), i["timeCreated"][:16].replace("T", " "), f"{int(i['size']) / 1e6:6.1f} MB", "older  " if i.get("timeDeleted") else "current", (i.get("metadata") or {}).get("new", ""))
    sys.exit()
if len(sys.argv) != 4: sys.exit(__doc__)
film, name, new = sys.argv[1:]
name += "" if "." in name else os.path.splitext(film)[1]
data = open(film, "rb").read(); md5 = base64.b64encode(hashlib.md5(data).digest()).decode(); had = look(name); before = had.get("generation", "0")
if had.get("md5Hash") == md5: sys.exit(f"{name}: this very film is there already")
code = os.environ.get("CODE") or subprocess.run(["git", "-C", os.path.dirname(os.path.abspath(__file__)), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
about = {"name": name, "contentType": "video/mp4" if name.endswith(".mp4") else "image/png" if name.endswith(".png") else "text/plain; charset=utf-8", "md5Hash": md5, "metadata": {"new": new, "code": code}}
edge = "strata-film-edge-7f3a"
with tempfile.NamedTemporaryFile(delete=False) as t:
    t.write((f"--{edge}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{json.dumps(about)}\r\n--{edge}\r\nContent-Type: {about['contentType']}\r\n\r\n").encode() + data + f"\r\n--{edge}--\r\n".encode())
# (only over the version that was looked at just now: never over one that someone else has put there meanwhile)
said = ask("-X", "POST", "-H", f"Content-Type: multipart/related; boundary={edge}", "-H", "Expect:", "--data-binary", "@" + t.name, f"{AT}/upload/storage/v1/b/{STORE}/o?uploadType=multipart&ifGenerationMatch={before}")
os.remove(t.name); now = look(name)
if now.get("md5Hash") != md5: sys.exit(f"NOT KEPT: {name}: " + json.dumps(said.get("error", {}).get("message", said))[:300].replace(STORE, "STORE"))
print(f"kept: {name}, {int(now['size']) / 1e6:.1f} MB, " + ("a new version of it" if before != "0" else "the first of it"))
