"""Search Wikimedia Commons for photos.  Usage: python3 pipeline/search_images.py "first computer mouse" "Douglas Engelbart" ...
Prints file names; put the good ones in <story>/images.json as {"key": "File name.jpg"} (without "File:"), then run fetch_images.py.
"""
import json, sys, time, urllib.request, urllib.parse, urllib.error

UA = {"User-Agent": "reels-tool/0.1 (research script)"}
def get(u):
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA)))
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(10 * (i + 1))          # Wikimedia rate limit: wait and retry
for q in sys.argv[1:]:
    r = get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(
        {'action': 'query', 'list': 'search', 'srsearch': q, 'srnamespace': 6, 'srlimit': 8, 'format': 'json'}))
    print('##', q)
    for x in r['query']['search']:
        if not x['title'].lower().endswith(('.pdf', '.djvu', '.ogv', '.ogg', '.webm')): print('  ', x['title'][5:])
    time.sleep(3)
