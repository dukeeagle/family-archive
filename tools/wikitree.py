"""Capture a dated WikiTree surname index. Use a new private scratch directory per run."""
import argparse
import hashlib
import json
import re
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

API = 'https://api.wikitree.com/api.php'

APP = 'FamilyArchive'
SEARCH = 'Id,Name,FirstName,MiddleName,LastNameAtBirth,LastNameCurrent,LastNameOther,BirthDate,DeathDate,BirthLocation,DeathLocation,IsLiving,Privacy'
DETAIL = 'Id,Name,FirstName,MiddleName,RealName,LastNameAtBirth,LastNameCurrent,LastNameOther,Nicknames,Suffix,BirthDate,DeathDate,BirthLocation,DeathLocation,Father,Mother,Spouses,IsLiving,Privacy,DataStatus,IsRedirect,Touched,Photo,Bio'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def capture(folder, log, label, params):
    """The body is a checkpoint. A failed page never replaces a good one."""
    path = folder / (label + '.json')
    if not path.exists():
        time.sleep(2)
        url = API + '?' + urlencode(params, safe=',')
        with urlopen(Request(url, headers={'User-Agent': 'Mozilla'}), timeout=60) as r:
            data = r.read()
        result = json.loads(data)[0]
        if result['status']:
            raise ValueError(result['status'])
        path.write_bytes(data)
    data = path.read_bytes()
    stamp = datetime.fromtimestamp(path.stat().st_mtime, timezone.utc)
    log.append(dict(page=label, utc=stamp.isoformat(timespec='seconds'),
                    bytes=len(data), sha256=digest(data)))
    result = json.loads(data)[0]
    if result['status']:
        raise ValueError(result['status'])
    return result


def search(folder, log, mode):
    rows = []
    total = None
    while total is None or len(rows) < total:
        params = dict(action='searchPerson', LastName=SURNAME, skipVariants=1,
                      lastNameMatch=mode, sort='first', limit=100)
        label = mode + str(len(rows))
        if mode == 'all' and not rows:
            label = 'first'
        else:
            params['start'] = len(rows)
        result = capture(folder, log, label, dict(**params, fields=SEARCH, appId=APP))
        if result['start'] != len(rows) or (total is not None and result['total'] != total):
            raise ValueError('Page shifted. Recheck with a fresh capture.')
        total = result['total']
        page = result['matches']
        if not page and len(rows) < total:
            raise ValueError('Incomplete page')
        rows.extend(page)
    if len(rows) != total or len({r['Id'] for r in rows}) != total:
        raise ValueError('Missing or duplicate WikiTree IDs')
    return rows


def eligible(p):
    return p.get('Privacy') == 60 and p.get('IsLiving') == 0 and bool(p.get('Name'))


def citations(bio):
    """Retain specific record links, never prose, sharing codes or contributor names."""
    # Some FamilySearch citations wrap the record key at the hyphen.
    bio = re.sub(r'(ark:/61903/1:1:[A-Z0-9]{3,5}-)\s*\n([A-Z0-9]{3,5})\b', r'\1\2', bio)
    links = []
    for match in re.finditer(
        r'https?://data\.matricula-online\.eu/[a-zA-Z0-9/%+._-]+\?pg=\d+'
        r'|https?://(?:www\.)?familysearch\.org/(?:ark:/61903/[13]:1:[A-Z0-9]{3,5}(?:-[A-Z0-9]{1,5})+(?:\?i=\d+)?|tree/person/(?:details|family)/[A-Z0-9-]+)'
        r'|\{\{FamilySearch Record\|([A-Z0-9-]+)'
        r'|(?:\{\{FindAGrave\||Find a Grave Memorial no\. |findagrave\.com/(?:memorial/|cgi-bin/fg\.cgi\?page=gr&GRid=))(\d+)',
        bio, re.I
    ):
        record, grave = match.groups()
        if grave:
            url = 'https://www.findagrave.com/memorial/' + grave
        elif record:
            url = 'https://www.familysearch.org/ark:/61903/1:1:' + record
        else:
            url = match[0].replace('http://', 'https://').replace('://familysearch.', '://www.familysearch.')
        if url not in links:
            links.append(url)
    return links


def event(p, label):
    field = label + 'Date'
    date = p[field].removesuffix('-00').removesuffix('-00')
    return dict(date='' if date == '0000' else date, qualifier=p['DataStatus'].get(field, ''),
                place=p[label + 'Location'])


def profile(p, ids):
    key = p['Name']
    surname = p['LastNameAtBirth']
    current = p['LastNameCurrent']
    if surname == SURNAME:
        group = 'birth'
    elif current == SURNAME:
        group = 'current'
    elif SURNAME in [s.strip() for s in p['LastNameOther'].split(',')]:
        group = 'other'
    else:
        raise ValueError('Review surname for ' + key)
    name = ' '.join(filter(None, [p['FirstName'], p['MiddleName'],
                    '(' + surname + ') ' + current if current and surname != current else surname,
                    p['Suffix']]))
    parents = [ids[p[k]] for k in ['Father', 'Mother'] if p[k] in ids]
    # WikiTree returns spouse IDs as strings and parent IDs as numbers.
    spouses = [ids[int(s['Id'])] for s in p['Spouses'] if eligible(s) and
               int(s['Id']) in ids and not int(s['DoNotDisplay'])]
    return dict(key=key, group=group, name=name, birthSurname=surname, current=current,
                other=p['LastNameOther'], birth=event(p, 'Birth'), death=event(p, 'Death'),
                parents=parents, spouses=spouses, records=citations(p['bio']),
                edited=datetime.strptime(p['Touched'], '%Y%m%d%H%M%S').date().isoformat())


def collect(folder, output):
    folder.mkdir(parents=True, exist_ok=True, mode=0o700)
    log = []
    rows = search(folder, log, 'all')
    birth = search(folder, log, 'birth')
    keys = {r['Name'] for r in birth if r.get('Name')}
    if keys != {r['Name'] for r in rows if r.get('LastNameAtBirth') == SURNAME}:
        raise ValueError('Birth and all-name searches disagree')
    ids = {r['Id']: r['Name'] for r in rows if eligible(r)}
    profiles = []
    # The API accepts up to 1,000 keys. Keep GET URLs short and easy to resume.
    for start in range(0, len(ids), 300):
        part = list(ids)[start:start+300]
        result = capture(folder, log, 'details' + (str(start) if start else ''),
                         dict(action='getPeople', appId=APP, fields=DETAIL,
                              keys=','.join(map(str, part))))
        if set(result['people']) != set(map(str, part)):
            raise ValueError('Missing or merged profiles')
        for pid in part:
            p = result['people'][str(pid)]
            if not eligible(p) or p['Name'] != ids[pid] or p['IsRedirect']:
                raise ValueError('Profile changed. Recheck this snapshot.')
            profiles.append(profile(p, ids))
    profiles.sort(key=lambda r: r['key'])
    if len(set(ids.values())) != len(profiles):
        raise ValueError('Duplicate profile key')
    coverage = dict(hub=HUB, api=API, application=APP, checked=log[-1]['utc'][:10],
                    groups=Counter(p['group'] for p in profiles), requests=log)
    for key, data in [('birthSearch', birth), ('allSearch', rows)]:
        coverage[key] = dict(total=len(data), open=sum(map(eligible, data)),
                             limited=sum(bool(x.get('Name')) and not eligible(x) for x in data),
                             redacted=sum(not x.get('Name') for x in data))
    output.mkdir(parents=True, exist_ok=True)
    for key, data in [('coverage', coverage), ('profiles', profiles)]:
        (output / (key + '.json')).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    print(coverage['groups'], coverage['birthSearch'], coverage['allSearch'])
    print('Extracted', sum(len(p['records']) for p in profiles), 'record links')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('surname')
    parser.add_argument('scratch', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    SURNAME = args.surname
    HUB = 'https://www.wikitree.com/genealogy/' + SURNAME.upper()
    collect(args.scratch, args.output)
