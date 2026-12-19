"""Load the learner's course from my-plan/course.json.

The AI assistant writes that file from the interview, following
templates/course-format.md. Anything optional that it leaves out gets a
sensible default here, so the dashboard always has the shape it expects.
"""
import json

from .config import COURSE_FILE, PRACTICE, ROOT, settings

MODES = {
    'A': ['Independent', 'Let me attempt it before you respond. Reference material only. Do not do the task for me or give hints. If I have been stuck for 15 minutes, explain only the problem I hit and record that help.'],
    'B': ['Tutor', 'Teach the idea in plain language first. Walk through a concrete example, then guide one small variation. Only afterwards ask me to explain it back.'],
    'C': ['Build together', 'Explain each new idea with a different example. Then help me write a short goal and a check for done. Work through it with me, check the result and invite me to explain a decision.'],
    'H': ['Assessment', 'Assess only after guided practice. Give one unfamiliar task at a time on skills I have already studied. Wait for my attempt with no solution or hints. Ask one follow-up. Record what you observed separately from self-report and inference.'],
    'O': ['Live exercise', 'Play the customer or stakeholder. Let me clarify and work independently. Afterwards score discovery, delivery, judgement, explanation and trade-offs.'],
    'W': ['Work study', 'Learning only. Use public information and fictional examples. Do not request work material or create portfolio work. Track time only. Keep workplace notes on the work device.'],
    'R': ['Reflection', 'Ask what I did, learned, got stuck on, did independently and will try next. Do not supply my answers.'],
    'X': ['Exam', 'Plan preparation or a retrospective only. Do not assist during a live exam or collect exam questions.'],
}
STUDY_MODES = {
    'A': 'Try it by yourself using reference material. Save walkthroughs for afterwards. If stuck for 15 minutes, you may ask for an explanation of the problem only. Note any help.',
    'B': 'Start with a worked example from your assistant, try a variation together and explain what changed.',
    'C': 'Learn how it works with your assistant first. Agree on one small goal, review the result together and check it.',
    'H': 'One unfamiliar task at a time on skills you have practised. No hints during the attempt.',
    'O': 'Your assistant plays the customer. Clarify first, then work it through and explain your choices.',
    'W': 'Learning only, using public material. Time is recorded, notes stay on your work device.',
    'R': 'Look back in your own words: what you did, what clicked and what is next.',
    'X': 'Prepare or debrief an exam. No help during a live exam.',
}
CAPS = ['Concepts', 'Independent', 'AI-assisted', 'Operations', 'Judgement']
KINDS = ['personal', 'pilot', 'work', 'writing', 'extra', 'exam', 'credential']
QUICK = dict(id='quick', kind='other', mode='B', unit=-2, title='Other learning', minutes=30,
             task='Capture a course, chapter, conversation or independent exercise.', refs='', prep='', line='quick',
             steps=[], readings=[], helpers=[], related=[], learnFirst=[], sources=[], success='', goal='', day='')
LESSON_LISTS = ('steps', 'readings', 'helpers', 'related', 'learnFirst', 'sources')
LESSON_TEXT = ('task', 'prep', 'refs', 'day', 'line', 'success', 'goal')
SKELETON = ('units', 'phases', 'lessons', 'skills', 'links', 'focus', 'requests', 'credentials', 'certLessons',
            'stages', 'milestones', 'foundationSections')
MAPPINGS = ('prompts', 'routes', 'resources', 'journey', 'roles', 'modes', 'studyModes', 'meta', 'lab', 'guide', 'voice')


def empty():
    c = {k: [] for k in SKELETON}
    c.update({k: {} for k in MAPPINGS})
    return c


def read():
    if not COURSE_FILE.exists():
        return empty()
    try:
        raw = json.loads(COURSE_FILE.read_text(encoding='utf-8'))
        if not isinstance(raw, dict):
            raise ValueError
    except (OSError, ValueError) as err:
        raise ValueError('my-plan/course.json could not be read. Ask your assistant to run "python3 -B learn.py check" and fix it.') from err
    return raw


def prepare(s, kind):
    s.setdefault('kind', kind)
    s.setdefault('mode', 'B')
    s.setdefault('unit', 0)
    s.setdefault('minutes', 30)
    for key in LESSON_LISTS:
        s.setdefault(key, [])
    # Assessments link to the skills page, reflections to earlier notes.
    s.setdefault('line', {'H': 'assess', 'R': 'review'}.get(s['mode'], ''))
    for key in LESSON_TEXT:
        s.setdefault(key, '')
    s.setdefault('type', '')


def normalise(raw):
    c = empty()
    c.update({k: v for k, v in raw.items() if v is not None})
    c['modes'] = {**MODES, **{k: list(v) for k, v in (c['modes'] or {}).items()}}
    c['studyModes'] = {**STUDY_MODES, **(c['studyModes'] or {})}
    c['caps'] = CAPS
    c['meta'] = {'title': 'Learning Compass', 'region': '', 'goal': '', 'roleNote': '', 'checked': '', **(c['meta'] or {})}
    c['meta']['ready'] = bool(c['lessons'])
    for s in c['lessons']:
        prepare(s, 'personal')
    for s in c['certLessons']:
        prepare(s, 'credential')
    # Routes: full is every personal lesson in order; focus is the focus groups, or else the full route.
    routes = dict(c['routes'] or {})
    if not routes.get('full'):
        routes['full'] = [s['id'] for s in c['lessons'] if s['kind'] in ('personal', 'pilot')]
    if not routes.get('focus'):
        routes['focus'] = [i for f in c['focus'] for i in f.get('ids', [])] or list(routes['full'])
    c['routes'] = {'focus': routes['focus'], 'full': routes['full']}
    if not c['focus'] and c['routes']['focus']:
        c['focus'] = [{'name': 'Focus path', 'ids': c['routes']['focus']}]
    # Units and the stops on the map.
    units = sorted({s['unit'] for s in c['lessons'] if isinstance(s.get('unit'), int) and s['unit'] >= -1})
    known = {u.get('n') for u in c['units']}
    for n in units:
        if n not in known:
            c['units'].append({'n': n, 'phase': 0, 'title': 'Unit ' + str(n), 'milestone': ''})
    c['units'].sort(key=lambda u: u.get('n', 0))
    for u in c['units']:
        stop = c['journey'].setdefault(str(u['n']), {})
        stop.setdefault('label', u.get('title') or 'Unit ' + str(u['n']))
        stop.setdefault('skill', stop['label'])
        stop.setdefault('proof', '')
        stop.setdefault('skills', [])
        stop.setdefault('uses', {})
        stop.setdefault('rest', False)
    if not c['stages'] and units:
        c['stages'] = [{'label': 'Your path', 'description': '', 'units': [n for n in units if n >= 0]}]
    # Resources know which lessons use them.
    for key, r in c['resources'].items():
        r.setdefault('id', key)
        r.setdefault('title', key)
        r.setdefault('kind', 'Guide')
        r.setdefault('section', '')
        r.setdefault('url', '')
        r.setdefault('links', [])
        r.setdefault('cost', 'free')
        r['lessons'] = [s['id'] for s in c['lessons'] + c['certLessons'] if key in s.get('readings', [])]
    c['resources'] = {k: r for k, r in c['resources'].items() if r['lessons']}
    # Credentials and their study blocks.
    for cred in c['credentials']:
        cred.setdefault('ids', [s['id'] for s in c['certLessons'] if s.get('credential') == cred.get('id')])
        for key, value in (('slots', []), ('links', []), ('minutes', None), ('role', ''), ('detail', ''),
                           ('kind', 'Course'), ('provider', 'Other'), ('cost', ''), ('statuses', {})):
            cred.setdefault(key, value)
    by_id = {cred['id']: cred for cred in c['credentials']}
    for s in c['certLessons']:
        cred = by_id.get(s.get('credential'), {})
        s.setdefault('provider', cred.get('provider', ''))
        s.setdefault('resourceLinks', cred.get('links', []))
    for r in c['roles'].values():
        r.setdefault('icon', 'BriefcaseBusiness')
        r.setdefault('milestones', [])
        for key in ('employer', 'goal', 'history', 'gap', 'titles', 'facts'):
            r.setdefault(key, '' if key != 'facts' else [])
    for sk in c['skills']:
        sk.setdefault('scores', ['n/a'] * 5)
        sk.setdefault('target', '')
        sk.setdefault('evidence', True)
    for item in c['links']:
        item.setdefault('group', 'Links')
    lab = {'title': '', 'intro': '', 'categories': [], 'costs': {'review': 2, 'wrong': 10}, 'lessons': {}, **(c['lab'] or {})}
    c['lab'] = lab
    c['requests'] = c['requests'] or lab.get('requests', [])
    c['guide'] = {'intro': [], 'stages': [], 'gaps': [], **(c['guide'] or {})}
    c['voice'] = {'benchmark': '', 'audience': 'a non-specialist colleague', 'example': '', **(c['voice'] or {})}
    c['quick'] = QUICK
    return c


LOAD_ERROR = ''


def load():
    """Never fail on import, so the checker can still run and show where a mistake is."""
    global LOAD_ERROR
    try:
        return normalise(read())
    except ValueError as err:
        LOAD_ERROR = str(err)
    except (KeyError, TypeError, AttributeError, IndexError):
        LOAD_ERROR = 'my-plan/course.json has mistakes. Ask your assistant to run "python3 -B learn.py check" and fix them.'
    return normalise(empty())


COURSE = load()
INDEX = {s['id']: s for s in COURSE['lessons'] + COURSE['certLessons'] + [QUICK]}
BY_ID = {c['id']: c for c in COURSE['credentials']}
MODULES = {s['id']: s for s in COURSE['certLessons']}
REQUESTS = COURSE['requests']
CATEGORIES = [x['id'] if isinstance(x, dict) else x for x in COURSE['lab']['categories']] or ['first', 'second', 'review']


def assistant():
    return settings()['assistant'].get('name') or 'your AI assistant'


def study_text(key):
    s = INDEX[key]
    blocks = []
    if s.get('learnFirst'):
        blocks.append('Learn first\n' + '\n'.join(k + ' · ' + INDEX[k]['title'] for k in s['learnFirst'] if k in INDEX))
    if s.get('intro'):
        i = s['intro']
        blocks.extend([i.get('topic', '') + '\n' + i.get('idea', ''), 'Worked example\n' + i.get('example', ''),
                       'Practise together\n' + i.get('practice', ''), 'After the learner has tried it\n' + i.get('reveal', '')])
    for milestone in s.get('career', []):
        role = COURSE['roles'].get(milestone['role'], {'name': milestone['role']})
        blocks.append('Portfolio · ' + role['name'] + '\n' + milestone['proof'] +
                      '\nOffer to record my own evidence in the evidence field. Distinguish what I did myself, what a team did and untested assumptions.')
    if s.get('tip'):
        blocks.append(s['tip'])
    for item in s.get('how', []):
        blocks.append('\n'.join(x for x in (item.get('title', '') + ' · ' + item.get('where', ''), item.get('code', ''), item.get('expect', '')) if x))
    for item in s.get('recovery', []):
        blocks.append('If interrupted · ' + item.get('title', '') + '\n' + item.get('code', '') + '\n' + item.get('expect', ''))
    if s.get('sourceFiles'):
        blocks.append('Lab files under my-plan/practice\n' + '\n'.join(s['sourceFiles']))
    if s.get('verification'):
        blocks.append('For completion, confirm this observed result with me. ' + s['verification'] +
                      ' Use --verified only on confirmation. A preview or unverified attempt is partial.')
    return '\n\n'.join(b for b in blocks if b.strip())


def instruction(s):
    if s['mode'] in ('A', 'O', 'H'):
        return ('Learn before assessment. Review the earlier lessons with me. If I have not studied a prerequisite, '
                'teach it with a different example and let me practise with help first. Wait until I am ready before starting the timer or assessment. '
                'Only then use the independent rules. Never give the solution to the scored task.')
    if s['mode'] in ('B', 'C', 'W'):
        return ('Teach first. Open with a short explanation in plain language and a different worked example. '
                'Demonstrate one step before asking me to try a variation. Wait for my response. Do not start with a quiz or assessment.')
    return 'Give one short introduction and wait for my response.'


def prompt(key):
    s = INDEX[key]
    note = ('Record the elapsed time only, without workplace content.' if s['kind'] == 'work' else
            'At the close, ask me for actual minutes, my own takeaway and what I would try next. Save the session with "python3 -B learn.py log" using my words. Mark complete only if I confirm it.')
    context = ''
    if s.get('steps'):
        context = '\n'.join(str(i) + '. ' + step for i, step in enumerate(s['steps'], 1))
    if s.get('sample'):
        context += '\n\n' + s.get('sampleLabel', 'Example') + '\n' + s['sample']
    if s.get('success'):
        context += '\n\nCheck the result\n' + s['success']
    if s.get('coach'):
        context += '\n\n' + s['coach']
    if s['kind'] == 'credential' and s.get('credential') in BY_ID:
        context += '\nUse ' + BY_ID[s['credential']]['title'] + '. No assistance with a live exam. Only I may mark a credential as received.'
    resources = [COURSE['resources'][code] for code in s.get('readings', []) if code in COURSE['resources']]
    return '\n\n'.join(i for i in [
        'Teach me session ' + key + ' from Learning Compass in ' + str(ROOT) + '. Read its AGENTS.md first. Keep all practice files inside ' + str(PRACTICE) + '.',
        s['title'] + ' · ' + (str(s['minutes']) + ' min' if s['minutes'] else 'self-timed') + ' · ' + COURSE['modes'][s['mode']][0],
        instruction(s), s.get('assignment', ''), s['task'], study_text(key), context.strip(), COURSE['modes'][s['mode']][1],
        ('Only I sign in, publish, roll back or delete public resources. No paid services, card entry, employer account or project uploads.'
         if any(i.get('where') == 'publish' for i in s.get('how', [])) else ''),
        ('Resources for this session\n' + '\n'.join(r['title'] + (' · ' + r['section'] if r['section'] else '') + ' ' + r['url'] for r in resources)) if resources else '',
        '\n'.join(name + ' · ' + url for r in resources for name, url in r.get('links', [])),
        '\n'.join(name + ' · ' + url for name, url in s.get('resourceLinks', [])),
        note] if i)
