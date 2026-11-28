import json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse

S = "/private/tmp/claude-501/-Users-roshan-Squad-Claude/81caac59-5ebb-422c-8e51-5187b9e67de4/scratchpad/"
subprocess.run(["curl", "-s", "-o", S + "snap.json", "https://branly-ai.vercel.app/api/snapshot"])
d = json.load(open(S + "snap.json"))
brands = {b["id"]: b for b in d["brands"]}
pubs = d["publications"]
issues = []
def bad(kind, where, msg): issues.append((kind, where, msg))

ids = set()
for p in pubs:
    w = f'{brands[p["brandId"]]["name"]}/{p["name"]}'
    if p["id"] in ids: bad("DUP_ID", w, p["id"])
    ids.add(p["id"])
    u = urlparse(p["articleUrl"])
    if u.scheme not in ("http", "https") or not u.netloc: bad("BAD_URL", w, p["articleUrl"])
    if not u.netloc.replace("www.", "").endswith(p["domain"].replace("www.", "")): bad("DOMAIN_MISMATCH", w, f'{p["domain"]} vs {u.netloc}')
    for k in ("articleTitle", "name"):
        if re.search(r"&#?\w+;|undefined|null|NaN", p[k]): bad("DIRTY_TEXT", w, p[k][:80])
    if set(p["assets"]) != {"branly_agency", "brand_direct"}: bad("ASSETS", w, list(p["assets"]))
    for persona, a in p["assets"].items():
        for f, v in a.items():
            if isinstance(v, str) and re.search(r"undefined|\bnull\b|NaN|\{\{|\$\{", v): bad("DIRTY_ASSET", w, f"{persona}.{f}: {v[:60]}")
        if len(a["pitchBody"]) < 200: bad("SHORT_PITCH", w, persona)
    roles = [c["roleCategory"] for c in p["contacts"]]
    if sorted(roles) != sorted(["Author", "Section Editor", "Affiliate / Partnerships"]): bad("ROLES", w, roles)
    for c in p["contacts"]:
        if c["email"] and (".example" in c["email"] or "@" not in c["email"]): bad("FAKE_EMAIL", w, c["email"])
        if not c["fullName"].startswith("Unresolved") and c["verificationStatus"] == "Needs Manual LinkedIn" and c["confidenceScore"] > 60: bad("STATUS_CONF", w, c["fullName"])
        if c["verificationStatus"] in ("Verified Public Source", "Masthead Confirmed") and not (c["provenanceUrl"] and c["provenanceSnippet"]): bad("NO_PROVENANCE", w, c["fullName"])
        if not 0 <= c["confidenceScore"] <= 100: bad("CONF_RANGE", w, c["confidenceScore"])
        if c["email"] and not c["provenanceUrl"]: bad("EMAIL_NO_SOURCE", w, c["email"])
    if p["brandMentioned"] and p["outreachStatus"] == "Ready to Pitch": pass
    if p["outreachStatus"] == "Listed" and not p["brandMentioned"]: bad("LISTED_NOT_MENTIONED", w, "")
    b = brands[p["brandId"]]
    for c in p["competitorsMentioned"]:
        if c not in b["competitors"] and not p["id"].startswith("seed_pub_x"): pass

for b in brands.values():
    w = b["name"]
    if not b["valueProps"]: bad("NO_PROPS", w, "")
    if not b.get("visibility"): bad("NO_VIS", w, "")
    else:
        v = b["visibility"]
        if v["visibilityPct"] > v["leaderPct"] and v["leader"]: bad("VIS_ORDER", w, f'{v["visibilityPct"]}>{v["leaderPct"]}')
        for s in v["shares"]:
            if not 0 <= s["pct"] <= 100: bad("SHARE_RANGE", w, s)
    if not re.match(r"^[a-z0-9.-]+\.[a-z]{2,}$", b["domain"]): bad("BAD_DOMAIN", w, b["domain"])
    if b["name"].lower() not in " ".join(b["competitors"]).lower() and False: pass

# URL liveness
def check(p):
    try:
        r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-L", "-m", "12", "-A", "Mozilla/5.0 Chrome/124", "-w", "%{http_code} %{url_effective}", p["articleUrl"]], capture_output=True, text=True).stdout
        code, final = r.split(" ", 1)
        return p, int(code), final
    except Exception as e:
        return p, 0, str(e)
with ThreadPoolExecutor(8) as ex:
    res = list(ex.map(check, pubs))
dead = [(brands[p["brandId"]]["name"], p["name"], c, p["articleUrl"][:80]) for p, c, f in res if c in (0, 404, 410) or c >= 500]
blocked = [(brands[p["brandId"]]["name"], p["name"], c) for p, c, f in res if c in (401, 403, 429)]
moved = [(brands[p["brandId"]]["name"], p["name"], p["articleUrl"][:60], f[:70]) for p, c, f in res if c == 200 and urlparse(f).path.rstrip("/") != urlparse(p["articleUrl"]).path.rstrip("/") and urlparse(f).path in ("", "/")]

print("brands", len(brands), "pubs", len(pubs))
from collections import Counter
for k, n in Counter(i[0] for i in issues).items(): print("ISSUE", k, n)
for i in issues[:40]: print("  ", i)
print("DEAD URLS", len(dead)); [print("  ", x) for x in dead]
print("BOT-BLOCKED (unverifiable)", len(blocked)); [print("  ", x) for x in blocked]
print("REDIRECT TO HOMEPAGE", len(moved)); [print("  ", x) for x in moved]
