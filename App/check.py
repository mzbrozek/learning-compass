"""Check my-plan/course.json and settings.json before the dashboard opens.

Errors stop the dashboard from working properly. Warnings are worth fixing.
The assistant runs "python3 learn.py check" after every change to the course.
"""
import json
import re

from .config import COURSE_FILE, JOBS_FILE, SETTINGS_FILE, settings
from .course import LESSON_LISTS, LESSON_TEXT, MAPPINGS, SKELETON

ID = r'[a-z0-9][a-z0-9-]{1,40}'
MODES = set('ABCHOWRX')
KINDS = {'personal', 'pilot', 'work', 'writing', 'extra', 'exam'}
TYPES = {'', 'assessment'}
TOP = {'meta', 'units', 'stages', 'lessons', 'focus', 'resources', 'roles', 'journey', 'skills', 'credentials',
       'certLessons', 'lab', 'voice', 'guide', 'delivery', 'milestones', 'links', 'prompts', 'routes', 'requests',
       'foundationSections'}
LESSON_KEYS = {'id', 'title', 'unit', 'mode', 'minutes', 'task', 'steps', 'success', 'kind', 'type', 'readings',
               'practises', 'learnFirst', 'related', 'intro', 'tip', 'terms', 'sample', 'sampleLabel', 'sampleNote',
               'sampleFirst', 'how', 'delivery', 'verification', 'career', 'voice', 'recall', 'assignment', 'prep',
               'refs', 'credential', 'readingNote', 'relatedTitle', 'platform', 'platformLinks', 'line', 'goal',
               'helpers', 'sources', 'day'}
FREE = {'free', 'free-audit', 'library', 'owned'}
ICONS = {'BriefcaseBusiness', 'Code', 'CodeXml', 'Network', 'ChartLine', 'Users', 'Compass', 'Award', 'BookOpen',
         'Route', 'Layers3', 'ShieldCheck', 'MessagesSquare', 'BrainCircuit', 'Waypoints', 'Settings', 'FileText'}
RESOURCE_KINDS = {'Book', 'Guide', 'Video', 'Course', 'Paper', 'Tool', 'Credential'}
NEEDED = ('id', 'title', 'unit', 'mode', 'minutes', 'task')


def is_url(v):
    return isinstance(v, str) and re.fullmatch(r'https://[^\s<>"]+', v) is not None


LIST_FIELDS = set(SKELETON)
DICT_FIELDS = set(MAPPINGS) | {'delivery'}
LESSON_STRINGS = ('id', 'title', 'mode', 'kind', 'type', 'task', 'success', 'recall', 'voice') + LESSON_TEXT
LESSON_LIST_FIELDS = LESSON_LISTS + ('practises', 'career')


def shape(c):
    """Wrong types first, so the detailed checks below can trust the structure."""
    out = []
    for k, v in c.items():
        if k in LIST_FIELDS and not isinstance(v, list):
            out.append('"' + k + '" must be a list [ … ].')
        elif k in DICT_FIELDS and not isinstance(v, dict):
            out.append('"' + k + '" must be an object { … }.')
    if out:
        return out
    for k in ('lessons', 'certLessons', 'credentials', 'skills', 'units', 'stages', 'focus'):
        for i, x in enumerate(c.get(k) or []):
            if not isinstance(x, dict):
                out.append(k + ', item ' + str(i + 1) + ': must be an object { … }.')
    for r, v in (c.get('roles') or {}).items():
        if not isinstance(v, dict):
            out.append('roles.' + str(r) + ' must be an object { … }.')
    if out:
        return out
    for s in (c.get('lessons') or []) + (c.get('certLessons') or []):
        where = 'lesson ' + (s['id'] if isinstance(s.get('id'), str) else '?')
        for f in LESSON_STRINGS:
            if f in s and not isinstance(s[f], str):
                out.append(where + ': "' + f + '" must be text in quotes.')
        for f in ('unit', 'minutes'):
            if f in s and type(s[f]) is not int:
                out.append(where + ': "' + f + '" must be a whole number.')
        for f in LESSON_LIST_FIELDS:
            if f in s and not isinstance(s[f], list):
                out.append(where + ': "' + f + '" must be a list [ … ].')
        if 'intro' in s and not isinstance(s['intro'], dict):
            out.append(where + ': "intro" must be an object { … }.')
    return out


def check():
    """Never show a traceback: a crash here would hide the mistake the learner's assistant needs to fix."""
    try:
        return _check()
    except (TypeError, AttributeError, KeyError, IndexError) as e:
        print('Error · a field in course.json has the wrong type or shape (' + type(e).__name__ + ': ' + str(e) + '). '
              'Compare it with templates/course-format.md, then run this check again.')
        return 1


def _check():
    errors, warnings = [], []

    def err(msg):
        errors.append(msg)

    def warn(msg):
        warnings.append(msg)

    try:
        settings()
    except ValueError as e:
        err(str(e))
    if not COURSE_FILE.exists():
        print('No course yet: my-plan/course.json is missing. Run the interview in interview/ and write it as templates/course-format.md describes.')
        return 1
    try:
        c = json.loads(COURSE_FILE.read_text(encoding='utf-8'))
    except ValueError as e:
        print('course.json is not valid JSON: ' + str(e))
        return 1
    if not isinstance(c, dict):
        print('course.json must be one JSON object.')
        return 1
    problems = shape(c)
    if problems:
        for p in problems:
            print('Error · ' + p)
        print(str(len(problems)) + ' error(s). Fix these types first, then run this check again.')
        return 1
    lessons = c.get('lessons') or []
    cert_lessons = c.get('certLessons') or []
    for key in sorted(set(c) - TOP):
        warn('"' + key + '" is not a course field, so the dashboard ignores it. See templates/course-format.md.')
    meta = c.get('meta') or {}
    longest = meta.get('maxMinutes')
    if 'language' in meta and not (isinstance(meta['language'], str) and 2 <= len(meta['language'].strip()) <= 30):
        err('meta.language must be the name of the teaching language, e.g. "English" or "Dutch".')
    if longest is not None and (type(longest) is not int or not 15 <= longest <= 600):
        err('meta.maxMinutes must be a whole number of minutes from 15 to 600: the longest the learner can focus.')
        longest = None
    if not lessons:
        err('lessons: add at least one lesson.')
    ids = []
    for i, s in enumerate(lessons + cert_lessons):
        where = 'lesson ' + str(s.get('id', '#' + str(i + 1)))
        if not isinstance(s, dict):
            err(where + ': must be an object.')
            continue
        for key in NEEDED if s in lessons else ('id', 'title', 'credential'):
            if key not in s:
                err(where + ': missing "' + key + '".')
        if not re.fullmatch(ID, str(s.get('id', ''))):
            err(where + ': id must be lowercase letters, digits and dashes, like u01-build.')
        ids.append(s.get('id'))
        if s in lessons:
            if not isinstance(s.get('unit'), int) or s['unit'] < -1:
                err(where + ': unit must be a whole number, -1 for a starter lab or 0 and up.')
            if s.get('mode') not in MODES:
                err(where + ': mode must be one of A, B, C, H, O, W, R or X.')
            if s.get('kind', 'personal') not in KINDS:
                err(where + ': kind must be one of ' + ', '.join(sorted(KINDS)) + '.')
            if s.get('type', '') not in TYPES:
                err(where + ': type must be one of ' + ', '.join(sorted(t for t in TYPES if t)) + ' or left out.')
        if s.get('minutes') is not None and (type(s.get('minutes')) is not int or not 0 <= s['minutes'] <= 600):
            err(where + ': minutes must be a whole number from 0 to 600.')
        for key in ('steps', 'readings', 'related', 'learnFirst', 'helpers'):
            if key in s and not isinstance(s[key], list):
                err(where + ': "' + key + '" must be a list.')
        if isinstance(s, dict):
            for key in sorted(set(s) - LESSON_KEYS):
                warn(where + ': "' + key + '" is not a lesson field, so the dashboard ignores it.')
        if len(s.get('steps', [])) > 10:
            err(where + ': keep to 10 steps or fewer.')
        if s.get('kind') not in ('work',) and s in lessons and len(s.get('steps') or []) < 2:
            warn(where + ': add two to six steps so the learner knows what to do.')
        elif len(s.get('steps') or []) > 6:
            warn(where + ': ' + str(len(s['steps'])) + ' steps. Keep to six or split the lesson.')
        if s in lessons and longest and type(s.get('minutes')) is int and s['minutes'] > longest:
            warn(where + ': ' + str(s['minutes']) + ' minutes is longer than meta.maxMinutes (' + str(longest) + '). Split it.')
        if s in lessons and s.get('mode') in ('A', 'H') and not s.get('learnFirst'):
            warn(where + ': independent work and assessments need "learnFirst", the lessons that teach it.')
        if s in lessons and not s.get('success') and s.get('kind') != 'work':
            warn(where + ': add "success", a check the learner can see for themselves.')
        if s in lessons and s.get('kind') not in ('work', 'exam') and not s.get('recall') and not s.get('voice'):
            warn(where + ': add "recall", one question about this lesson. Voice reviews use it to know what to ask.')
    dupes = {i for i in ids if ids.count(i) > 1}
    if dupes:
        err('Lesson ids used twice: ' + ', '.join(sorted(map(str, dupes))) + '.')
    known = set(ids)
    resources = c.get('resources') or {}
    for s in lessons + cert_lessons:
        for key in ('related', 'learnFirst'):
            for ref in s.get(key, []):
                if ref not in known:
                    err('lesson ' + s.get('id', '?') + ': "' + key + '" names ' + str(ref) + ', which is not a lesson.')
        for ref in s.get('readings', []):
            if ref not in resources:
                err('lesson ' + s.get('id', '?') + ': reading ' + str(ref) + ' is not in resources.')
        costs = [resources[r].get('cost', 'free') for r in s.get('readings', []) if isinstance(resources.get(r), dict)]
        if 'paid' in costs and not FREE & set(costs):
            warn('lesson ' + s.get('id', '?') + ': a paid reading needs a free alternative in the same lesson.')
        for item in s.get('career', []):
            if item.get('role') not in (c.get('roles') or {}):
                err('lesson ' + s.get('id', '?') + ': career role ' + str(item.get('role')) + ' is not in roles.')
    for name, route in (c.get('routes') or {}).items():
        if name not in ('focus', 'full'):
            err('routes: only "focus" and "full" are allowed.')
        for ref in route:
            if ref not in known:
                err('routes.' + name + ': ' + str(ref) + ' is not a lesson.')
    for group in c.get('focus') or []:
        for ref in group.get('ids', []):
            if ref not in known:
                err('focus "' + str(group.get('name')) + '": ' + str(ref) + ' is not a lesson.')
    for key, r in resources.items():
        if not re.fullmatch(ID, key):
            err('resource ' + key + ': key must be lowercase letters, digits and dashes.')
        if not r.get('title'):
            err('resource ' + key + ': add a title.')
        if r.get('url') and not is_url(r['url']):
            err('resource ' + key + ': url must start with https://.')
        if not r.get('url'):
            warn('resource ' + key + ': no link. Add an https:// link the learner can open.')
        if r.get('kind', 'Guide') not in RESOURCE_KINDS:
            err('resource ' + key + ': kind must be one of ' + ', '.join(sorted(RESOURCE_KINDS)) + '.')
        if r.get('cost', 'free') not in ('free', 'free-audit', 'library', 'owned', 'paid'):
            err('resource ' + key + ': cost must be free, free-audit, library, owned or paid.')
        for pair in r.get('links', []):
            if not (isinstance(pair, list) and len(pair) == 2 and is_url(pair[1])):
                err('resource ' + key + ': each extra link is ["Label", "https://..."].')
        if not any(key in s.get('readings', []) for s in lessons + cert_lessons):
            warn('resource ' + key + ': no lesson uses it, so it will not show.')
    units = {s.get('unit') for s in lessons if isinstance(s.get('unit'), int)}
    for u in c.get('units') or []:
        if not isinstance(u.get('n'), int):
            err('units: each unit needs a whole number "n".')
    for stage in c.get('stages') or []:
        for n in stage.get('units', []):
            if n not in units:
                warn('stage "' + str(stage.get('label')) + '": unit ' + str(n) + ' has no lessons.')
        if len(stage.get('units', [])) > 10:
            err('stage "' + str(stage.get('label')) + '": the map shows at most 10 units per stage. Split it.')
    staged = {n for st in c.get('stages') or [] for n in st.get('units', [])}
    if c.get('stages'):
        missing = sorted(n for n in units if n >= 0 and n not in staged)
        if missing:
            err('stages: units ' + ', '.join(map(str, missing)) + ' are in no stage, so the map cannot show them.')
    roles = c.get('roles') or {}
    if not 1 <= len(roles) <= 3:
        err('roles: give one to three target roles.')
    for code, r in roles.items():
        if not re.fullmatch(r'[a-z][a-z0-9]{1,15}', code):
            err('role ' + code + ': key must be one short word: lowercase letters and digits, no dashes, up to 16 characters, like analyst.')
        for key in ('name', 'goal', 'gap'):
            if not r.get(key):
                err('role ' + code + ': add "' + key + '".')
        if r.get('icon') and r['icon'] not in ICONS:
            warn('role ' + code + ': icon ' + r['icon'] + ' is not one of ' + ', '.join(sorted(ICONS)) + '. A default is used.')
        if not 3 <= len(r.get('milestones', [])) <= 6:
            warn('role ' + code + ': give 3 to 6 milestones that produce evidence employers can see.')
        for m in r.get('milestones', []):
            if m.get('key') not in known:
                err('role ' + code + ': milestone ' + str(m.get('key')) + ' is not a lesson.')
    for code in roles:
        for stop, j in (c.get('journey') or {}).items():
            if j.get('uses') and code not in j['uses']:
                warn('journey ' + stop + ': no "uses" text for role ' + code + '.')
    skills = c.get('skills') or []
    if not skills:
        warn('skills: add the skill areas from the interview so the learner can rate them.')
    for i, sk in enumerate(skills, 1):
        if sk.get('id') != i:
            err('skills: ids must run 1, 2, 3 … in order (found ' + str(sk.get('id')) + ' at position ' + str(i) + ').')
        scores = sk.get('scores', [])
        if len(scores) != 5 or any(not re.fullmatch(r'n/a|[0-5][SIE]?', str(x)) for x in scores):
            err('skill ' + str(i) + ': scores are five values like "2S", "0" or "n/a".')
        if sk.get('target') and len(str(sk['target']).split(' / ')) != 3:
            err('skill ' + str(i) + ': target is three values "independent / operations / judgement", like "3 / n/a / 4".')
    creds = c.get('credentials') or []
    for cred in creds:
        if not cred.get('id') or not cred.get('title') or not cred.get('provider'):
            err('credential: each needs id, title and provider.')
        for pair in cred.get('links', []):
            if not (isinstance(pair, list) and len(pair) == 2 and is_url(pair[1])):
                err('credential ' + str(cred.get('id')) + ': each link is ["Label", "https://..."].')
        if not cred.get('links'):
            warn('credential ' + str(cred.get('id')) + ': add the official page link.')
        for ref in cred.get('slots', []):
            if ref not in known:
                err('credential ' + str(cred.get('id')) + ': slot ' + str(ref) + ' is not a lesson.')
    cred_ids = {x.get('id') for x in creds}
    for s in cert_lessons:
        if s.get('credential') not in cred_ids:
            err('certLesson ' + str(s.get('id')) + ': credential ' + str(s.get('credential')) + ' is not in credentials.')
    pilots = [s for s in lessons if s.get('kind') == 'pilot']
    lab = c.get('lab') or {}
    if pilots:
        req = c.get('requests') or lab.get('requests') or []
        cats = lab.get('categories') or []
        if not 4 <= len(req) <= 12:
            err('lab: a starter lab needs 4 to 12 example "requests".')
        if len(cats) != 3:
            err('lab: a starter lab needs exactly three categories, the last one meaning "a person decides".')
        for step, ref in (lab.get('lessons') or {}).items():
            if step not in ('frame', 'rules', 'eval', 'pitch'):
                err('lab.lessons: use frame, rules, eval and pitch.')
            if ref not in known:
                err('lab.lessons.' + step + ': ' + str(ref) + ' is not a lesson.')
    for item in c.get('links') or []:
        if not is_url(item.get('url')):
            err('links: "' + str(item.get('title')) + '" needs an https:// url.')
    text = json.dumps(c)
    for word in re.findall(r'\{\{[^}]+\}\}|TODO|TBD|lorem ipsum', text, flags=re.I)[:5]:
        err('Placeholder left in the course: ' + word + '.')
    if JOBS_FILE.exists():
        try:
            jobs = json.loads(JOBS_FILE.read_text(encoding='utf-8'))
            for j in jobs.get('jobs', []):
                if j.get('lesson') and j['lesson'] not in known:
                    err('jobs.json: ' + str(j.get('title')) + ' names lesson ' + str(j['lesson']) + ', which does not exist.')
                if j.get('url') and not is_url(j['url']):
                    err('jobs.json: ' + str(j.get('title')) + ' url must start with https://.')
        except (ValueError, AttributeError):
            err('jobs.json is not valid. See templates/course-format.md.')
    if SETTINGS_FILE.exists():
        s = settings()
        if s['notes'].get('kind') not in ('folder', 'obsidian'):
            err('settings.json: notes.kind is "folder" or "obsidian".')
        if s['assistant'].get('launch') not in ('none', 'codex'):
            err('settings.json: assistant.launch is "none" or "codex".')
    for w in warnings:
        print('Warning · ' + w)
    for e in errors:
        print('Error · ' + e)
    personal = [s for s in lessons if s.get('kind', 'personal') in ('personal', 'pilot')]
    hours = sum(s.get('minutes') or 0 for s in personal) / 60
    if errors:
        print(str(len(errors)) + ' error(s). Fix them, then run this check again.')
        return 1
    weekly = meta.get('weeklyHours') or [8, 10]
    weeks = hours / weekly[0] if isinstance(weekly, list) and weekly and isinstance(weekly[0], (int, float)) and weekly[0] > 0 else 0
    print('Course looks good · ' + str(len(lessons)) + ' lessons · ' + str(round(hours)) + ' hours of personal study'
          + (' · about ' + str(round(weeks)) + ' weeks at ' + str(weekly[0]) + ' hours a week' if weeks else '')
          + ' · ' + str(len(warnings)) + ' warning(s).')
    return 0
