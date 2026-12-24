"""Optional build step for silent, text-driven mouth shapes.
Run in the repository root after installing pypinyin==0.55.0.
"""
from collections import defaultdict
import json
import re
from pathlib import Path

from pypinyin import Style, lazy_pinyin


def class_id(syllable, final):
    # Tangible lip closures first, then the primary vowel. Only the two
    # motion categories are saved, never transcripts or audio.
    initials = (('b', 'p', 'm'), 'f', ('zh', 'ch', 'sh', 'r'),
                ('j', 'q', 'x', 's', 'z', 'c'), ('w', 'yu'))
    onset = next((k + 1 for k, prefix in enumerate(initials)
                  if syllable.startswith(prefix)), 0)
    if final in ('ao', 'iao'):
        vowel = 1
    elif final in ('ai', 'uai'):
        vowel = 2
    elif 'a' in final:
        vowel = 3
    elif final in ('i', 'in', 'ing') and onset != 3:
        vowel = 4
    elif final.startswith(('ü', 'v')):
        vowel = 5
    elif final in ('o', 'uo', 'ong', 'iong', 'ou', 'iou'):
        vowel = 6
    elif final in ('u', 'uen'):
        vowel = 7
    elif final.endswith(('ei', 'ie')):
        vowel = 8
    elif final == 'i' and onset == 3:
        vowel = 9
    else:
        vowel = 0
    return onset + vowel * 8


def main():
    texts = ['data', 'main', 'meeting', 'story', 'companion', 'lunch', 'office',
             'studio', 'credits', 'assignments']
    groups = defaultdict(set)
    seen = set()
    for name in texts:
        code = Path('game', name + '.js').read_text(encoding='utf-8')
        for fragment in re.findall(r'[一-鿿]+', code):
            syllables = lazy_pinyin(fragment, style=Style.NORMAL)
            finals = lazy_pinyin(fragment, style=Style.FINALS)
            for char, syllable, final in zip(fragment, syllables, finals):
                # Homographs keep their first reading. Misses have a neutral
                # fallback at runtime. This is not a general pinyin dictionary.
                if char not in seen:
                    groups[class_id(syllable, final)].add(char)
                    seen.add(char)
    result = {str(k): ''.join(sorted(groups[k])) for k in sorted(groups) if k}
    Path('game/art/articulation.json').write_bytes(
        (json.dumps(result, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
    print(len(seen), 'characters', len(groups), 'mouth shape pairs')


if __name__ == '__main__':
    main()
