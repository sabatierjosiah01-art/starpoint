"""Merge CelesTrak TLE files into one, without duplicates.
Keeps the crewed stations plus the 'visual' list of bright satellites."""
import sys

KEEP_STATIONS = {25544: 'ISS', 48274: 'Tiangong'}  # NORAD id -> short name
seen, out = set(), []
for i, path in enumerate(sys.argv[1:]):
    lines = [l.rstrip() for l in open(path) if l.strip()]
    for k in range(0, len(lines) - 2, 3):
        name, l1, l2 = lines[k].strip(), lines[k + 1], lines[k + 2]
        if not (l1.startswith('1 ') and l2.startswith('2 ')):
            continue
        num = int(l1[2:7])
        if num in seen or (i == 0 and num not in KEEP_STATIONS):
            continue
        seen.add(num)
        out += [name, l1, l2]
print('\n'.join(out))
