"""Download Wikimedia Commons images for a story and record their licence.
Usage: python3 pipeline/fetch_images.py public/stories/002-x images.json [width]
images.json = {"key": "File title on Commons (without File:)", ...}  ->  assets/<key>.jpg + assets/credits.json"""
import json, os, re, sys, time, urllib.parse, urllib.request
story, spec = sys.argv[1], json.load(open(sys.argv[2])); width = sys.argv[3] if len(sys.argv) > 3 else "1800"
UA = {"User-Agent": "reels-tool/0.1 (research script)"}
def get(url):
    for i in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read()
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(6 * (i + 1))
    raise SystemExit("rate limited")
os.makedirs(f"{story}/assets", exist_ok=True)
cp = f"{story}/assets/credits.json"; credits = json.load(open(cp)) if os.path.exists(cp) else {}
for k, f in spec.items():
    q = urllib.parse.urlencode({"action": "query", "format": "json", "titles": "File:" + f, "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": width, "iiextmetadatafilter": "LicenseShortName|Artist"})
    ii = list(json.loads(get("https://commons.wikimedia.org/w/api.php?" + q))["query"]["pages"].values())[0]["imageinfo"][0]; m = ii["extmetadata"]
    lic = m["LicenseShortName"]["value"]
    if re.search(r"\bNC\b|\bND\b|all rights", lic, re.I): print("SKIP (licence)", k, lic); continue
    out = f"{story}/assets/{k}.jpg"
    if not os.path.exists(out):
        time.sleep(2); data = get(ii.get("thumburl") or ii["url"])
        if (ii.get("thumburl") or ii["url"]).lower().endswith((".webp", ".png")):
            tmp = out + ".src"; open(tmp, "wb").write(data); os.system(f'ffmpeg -v error -y -i "{tmp}" -q:v 2 "{out}"'); os.remove(tmp)
        else: open(out, "wb").write(data)
    credits[k] = {"file": f, "page": ii["descriptionurl"], "license": lic, "author": re.sub("<[^>]+>", "", m.get("Artist", {}).get("value", "")).strip()[:80]}
    print(k, os.path.getsize(out) // 1024, "KB", lic); time.sleep(1.5)
json.dump(credits, open(cp, "w"), indent=1, ensure_ascii=False)
