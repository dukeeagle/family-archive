"""Index the local UTF-8 GEDCOM. Run with Python 3.9+.

This is a finding aid for the original export. Duplicate identities, incompatible
dates, unknown parentage and multiple versions of an event stay separate. Media
entries include descriptions and embedded texts. The GED contains no image binaries.
"""
from dataclasses import dataclass, field
from hashlib import sha256
import html
import json
from pathlib import Path
import re
from xml.etree import ElementTree

@dataclass
class Node:
    tag: str
    value: str = ""
    line: int = 0
    children: list = field(default_factory=list)

    def all(self, *tags):
        return [child for child in self.children if child.tag in tags]

    def get(self, tag):
        return next((x.value for x in self.children if x.tag == tag), "")

    def ids(self, *tags):
        return [x.value.strip("@") for x in self.all(*tags)]


def records(text):
    stack = [Node("ROOT")]
    for n, line in enumerate(text.splitlines(), 1):
        if not line.strip(): continue
        level, tag, *rest = line.split(" ", 2)
        value = rest[0] if rest else ""
        if tag.startswith("@"):
            tag, value = value, tag.strip("@")
        del stack[int(level) + 1:]
        if tag in ("CONC", "CONT"):
            stack[-1].value += ("\n" if tag == "CONT" else "") + value
        else:
            child = Node(tag, value, n)
            stack[-1].children.append(child)
            stack.append(child)
    return stack[0]


def citations(record):
    result = []
    for src in record.all("SOUR"):
        ref = dict(id=src.value.strip("@"), page=src.get("PAGE"), apid=src.get("_APID"))
        # Some tree citations list several record ids. Keep the role of each.
        pointers = src.all("_APID", "_HPID", "_WPID")
        if len(pointers) > 1 or src.get("_HPID") or src.get("_WPID"):
            ref["pointers"] = [dict(tag=x.tag, id=x.value) for x in pointers]
        for data in src.all("DATA"):
            ref["url"] = data.get("WWW")
        result.append(ref)
    return result


def events(record):
    result = []
    for ev in record.children:
        if ev.tag not in {"BIRT", "DEAT", "BURI", "BAPM", "RESI", "EVEN", "FACT",
                          "MARR", "DIV", "IMMI", "EMIG", "_MILT"} and not ev.get("PLAC"):
            continue
        date = ev.get("DATE")
        years = re.findall(r"(?<!\d)\d{4}(?!\d)", date)
        # A range, alternative years or "early 1800's" cannot be a single pin.
        year = int(years[0]) if len(years) == 1 and not re.search(
            r"(?i)\b(early|late|before|after|bef|aft)\b", date) else None
        place = ev.get("PLAC")
        # Some census entries split a street and a district into separate RESI
        # facts. Keep the shared source id rather than guessing the municipality.
        address = ev.get("ADDR")
        if not address and ev.tag == "RESI" and re.search(r"(?i) (?:st|street|ave|avenue|rd|road)\.?$", place):
            address = place
        result.append(dict(type=ev.tag, kind=ev.get("TYPE"), date=date, year=year,
                           place=place, address=address,
                           note=ev.get("NOTE"), sources=citations(ev), line=ev.line,
                           media=ev.ids("OBJE")))
    return result


def media_entry(obj):
    file = next(iter(obj.all("FILE")), Node("FILE"))
    meta = ElementTree.fromstring(obj.get("_META") or "<metadataxml/>")
    lines = []
    for line in meta.findall("content/line"):
        text = re.sub(r"<br\s*/?>", "\n", line.text or "", flags=re.I)
        lines.append(html.unescape(re.sub(r"<[^>]*>", "", text)).strip())
    form = next(iter(file.all("FORM")), Node("FORM"))
    return dict(title=file.get("TITL").strip(), kind=form.get("TYPE"),
                format=form.get("_STYPE"), bytes=int(form.get("_SIZE") or 0),
                date=obj.get("DATE"), place=obj.get("PLAC"), description=obj.get("_DSCR"),
                text="\n".join(lines).strip() or meta.findtext("transcription", ""),
                oid=obj.get("_OID"), line=obj.line)


def index(data):
    root = records(data.decode("utf-8-sig"))
    header = root.all("HEAD")[0]
    tree = next((t for s in header.all("SOUR") for t in s.all("_TREE")), Node("_TREE"))
    sources = {s.value: dict(title=s.get("TITL"), author=s.get("AUTH"),
                             publisher=s.get("PUBL"), apid=s.get("_APID"), line=s.line)
               for s in root.all("SOUR")}
    people = {}
    for person in root.all("INDI"):
        names = person.all("NAME") or [Node("NAME", "Unknown")]
        people[person.value] = dict(
            id=person.value, name=" ".join(names[0].value.replace("/", "").split()),
            names=[dict(name=n.value, sources=citations(n)) for n in names],
            sex=person.get("SEX"), line=person.line,
            parents=[], spouses=[], children=[], events=events(person),
            parentFamilies=person.ids("FAMC"), spouseFamilies=person.ids("FAMS"),
            sources=citations(person), media=person.ids("OBJE"),
            links=[dict(title=x.get("TITL"), url=x.get("NOTE")) for x in person.all("_WLNK")])
    families = []
    for family in root.all("FAM"):
        spouses = family.ids("HUSB", "WIFE")
        children = family.ids("CHIL")
        qualifiers = {c.value.strip("@"): {x.tag: x.value for x in c.all("_FREL", "_MREL")}
                      for c in family.all("CHIL") if c.all("_FREL", "_MREL")}
        families.append(dict(id=family.value, spouses=spouses, children=children,
                             husband=family.get("HUSB").strip("@"), wife=family.get("WIFE").strip("@"),
                             qualifiers=qualifiers, events=events(family), line=family.line,
                             sources=citations(family), media=family.ids("OBJE")))
        for child in children:
            people[child]["parents"].extend(spouses)
        for spouse in spouses:
            people[spouse]["spouses"].extend(x for x in spouses if x != spouse)
            people[spouse]["children"].extend(children)
    return dict(tree=tree.value, treeId=tree.get("RIN"), exported=header.get("DATE"),
                sha256=sha256(data).hexdigest(), people=list(people.values()), families=families,
                sources=sources, media={o.value: media_entry(o) for o in root.all("OBJE")})


if __name__ == "__main__":
    ARCHIVE = Path(__file__).resolve().parents[1] / "private"
    result = index((ARCHIVE / "ancestry.ged").read_bytes())
    (ARCHIVE / "ancestry.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for key in ("people", "families", "sources", "media"):
        print(f"{len(result[key])} {key}")
