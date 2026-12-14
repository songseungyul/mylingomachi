"""Compile a small ARPAbet dictionary of only the words used in this course. Requires cmudict."""
import json
import re
from pathlib import Path
import cmudict

words = set()
def collect(x):
    if isinstance(x,list):
        for y in x: collect(y)
    if isinstance(x,dict):
        for k,v in x.items():
            if k=='en' and isinstance(v,str):
                words.update(re.findall(r"[a-z]+(?:'[a-z]+)?",v.lower().replace('’',"'")))
            else: collect(v)
collect(json.loads(Path('public/content/en.json').read_text(encoding='utf8')))
phonemes = cmudict.dict()
data = {k:' '.join(phonemes[k][0]) for k in sorted(words) if k in phonemes}
Path('src/phones.json').write_text(json.dumps(data,indent=1)+'\n')
print("Unlisted words",sorted(words-data.keys()))
