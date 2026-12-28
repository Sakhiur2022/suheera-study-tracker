#!/usr/bin/env python3
"""usage: build_eng2_prep.py questions.md answers.md guide.md  ->  data.js"""
import re, sys, json
q, a, g = (open(f, encoding="utf-8").read() for f in sys.argv[1:4])
split = lambda t: re.split(r"^### (?:Passage )?(?=\d+)", t, flags=re.M)[1:]
cases = []
for qb, ab in zip(split(q), split(a)):
    head, body = qb.split("\n", 1)
    src = re.search(r"\[(.*?)\]", head)
    text = re.sub(r"\([a-j]\)\s*(\\?_)+", "~", body.strip().split("\n\n")[0])
    rows = re.findall(r"^- \([a-j]\) \*\*(.+?)\*\* · (.*)$", ab, re.M)
    blanks = [[x, re.findall(r"([a-z]+)-ও চলে", r), r.split("* · ")[-1]] for x, r in rows]
    assert text.count("~") == len(blanks) == 10, head
    cases.append([src.group(1) if src else "", text, blanks])
pairs, types = {}, []
for sec in re.split(r"^### ", g.split("## 6.")[1].split("## 7.")[0], flags=re.M)[1:]:
  types.append(sec.split("\n")[0].strip())
  for row in re.findall(r"^\|(.+)\|\s*$", sec, re.M):
    c = [x.strip().strip("`") for x in row.split("|")]
    if len(c) == 4 and c[2].strip("×").isdigit():
        pairs.setdefault(c[0], [c[0], c[1].strip("`*"), c[3], len(types) - 1])
open("practice/english-2/prepositions/data.js", "w", encoding="utf-8").write(
    "window.PREP=" + json.dumps({"cases": cases, "pairs": list(pairs.values()), "types": types}, ensure_ascii=False) + ";\n")
print(len(cases), "cases,", len(pairs), "pairs", list(pairs.values())[:4])
