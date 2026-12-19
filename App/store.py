"""One local progress file, one new Markdown note per personal session.

Notes go to my-plan/notes, or to an Obsidian vault if settings.json names one.
Only note titles appear in the log. The notes folder owns the text, including later edits.
"""
from contextlib import contextmanager
from datetime import date, datetime
import fcntl
import json
import os
from pathlib import Path
import re
import tempfile
import uuid
from urllib.parse import quote

from .course import INDEX, COURSE, MODES, REQUESTS, CATEGORIES, BY_ID, MODULES, CAPS
from .config import DATA, PLAN, DASHBOARD_PORT, settings, zone
from . import voice

NOTE_FIELDS=('did','idea','question','next','evidence')
GUIDE='Voice reviews'
INBOX_NOTE='Voice inbox'

def now():
    return datetime.now(zone())

def notes_place():
    """Where notes live: (kind, vault, inbox, project folder, hub title)."""
    n=settings()['notes']
    hub=safe_name(str(n.get('hub') or 'Learning Compass')) or 'Learning Compass'
    if n.get('kind')=='obsidian' and n.get('vault'):
        vault=Path(str(n['vault'])).expanduser()
        inbox=vault/safe_name(str(n.get('inbox') or '00 Inbox'))
        project=vault/Path(*[safe_name(x) for x in Path(str(n.get('project') or hub)).parts if safe_name(x)])
        return 'obsidian',vault,inbox,project,hub
    vault=PLAN/'notes'
    return 'folder',vault,vault,vault,hub

def text(value, maximum=6000):
    if not isinstance(value,str) or len(value)>maximum or '\x00' in value:
        raise ValueError('Invalid text. Shorten the entry and try again.')
    return value.strip()

def integer(value, lower, upper):
    if type(value) is not int or not lower<=value<=upper:
        raise ValueError(f'Use a whole number between {lower} and {upper}.')
    return value

def choice(value, choices):
    if not isinstance(value,str) or value not in choices:
        options=[str(c) for c in choices]
        if 0<len(options)<=12:
            raise ValueError('Choose one of: '+', '.join(options)+'.')
        raise ValueError('Choose a valid option. To look up a lesson ID, use learn.py find.')
    return value

def defaults():
    hours=COURSE['meta'].get('weeklyHours') or [8,10]
    target,stretch=(hours if isinstance(hours,list) and len(hours)==2 else [hours,hours])
    return {'version':1,'revision':0,'share':True,'route':'focus','target':int(60*target),'stretch':int(60*max(stretch,target)),
            'reading':{},'awards':{},'reviews':[],'reports':[],'pin':None,'status':{},'entries':[],'ratings':[],'lab':{},'checks':{}}

def current(s):
    keys=COURSE['routes'][s['route']]
    return s['pin'] or next((k for k in keys if s['status'].get(k) not in ['done','skipped']),None)

def safe_name(v):
    return re.sub(r'\s+',' ',re.sub(r'[|\\/:*?"<>#\[\]^\x00-\x1F]',' ',v)).strip(' .')[:63].strip()

def vault_names(vault):
    for base,dirs,files in os.walk(vault,followlinks=False):
        dirs[:]=[d for d in dirs if d!='_Private' and not d.startswith('.') and not (Path(base)/d).is_symlink()]
        for f in files:
            if f.lower().endswith('.md'):
                yield f[:-3].casefold()

def uri(kind,vault,name):
    if kind=='obsidian':
        return 'obsidian://open?vault='+quote(vault.name,safe='')+'&file='+quote(name,safe='')
    return '#note/'+quote(name,safe='')

def write_atomic(path,content):
    """fsync before replacing. Never truncate a previous snapshot."""
    fd,name=tempfile.mkstemp(dir=path.parent,prefix='.write-')
    try:
        with os.fdopen(fd,'w',encoding='utf-8') as f:
            f.write(content)
            f.flush()
            os.fsync(f.fileno())
        os.replace(name,path)
    finally:
        if os.path.exists(name):
            os.unlink(name)

class Stale(ValueError):
    pass

class Store:
    def __init__(self,data=DATA,place=None):
        self.dir=Path(data)
        self.kind,self.vault,self.inbox,self.project,self.hub_name=place or notes_place()
        self.path=self.dir/'progress.json'
        self.hub=self.project/(self.hub_name+'.md')

    def prepare_notes(self):
        """Create the notes folder and its index notes once. Never overwrite the learner's text."""
        if self.kind=='folder':
            if self.vault.is_symlink():
                raise ValueError('The notes folder must stay inside my-plan.')
            self.vault.mkdir(parents=True,exist_ok=True,mode=0o700)
        elif not self.vault.is_dir():
            return
        for folder in (self.inbox,self.project):
            if not folder.is_symlink() and folder.resolve().is_relative_to(self.vault.resolve()):
                folder.mkdir(parents=True,exist_ok=True)
        pages={self.hub:['# '+self.hub_name,'','Your learning notes. Each session and voice review adds a new note here.','',
                         'Open your dashboard: http://127.0.0.1:'+str(DASHBOARD_PORT)+'/','','[['+GUIDE+']]',''],
               self.project/(GUIDE+'.md'):['# '+GUIDE,'','Practise explaining what you learned out loud.','',
                         'Copy the review prompt from the dashboard into a voice chat. Paste the five-line scorecard back into the dashboard.','',
                         '~~~text',voice.setup(),'~~~','','[['+self.hub_name+']]',''],
               self.project/(INBOX_NOTE+'.md'):['# '+INBOX_NOTE,'','Paste VOICE1 scorecards below, one five-line card at a time. The dashboard imports new ones when it syncs.','']}
        for path,lines in pages.items():
            if path.parent.is_dir() and not path.exists() and not path.is_symlink():
                try:
                    with path.open('x',encoding='utf-8') as f:
                        f.write('\n'.join(lines))
                except FileExistsError:
                    pass

    def vault_ok(self):
        try:
            self.prepare_notes()
        except OSError:
            return False
        return (self.hub.is_file() and self.inbox.is_dir() and not self.inbox.is_symlink()
                and not self.hub.is_symlink() and self.hub.resolve().is_relative_to(self.vault.resolve())
                and self.inbox.resolve().is_relative_to(self.vault.resolve())
                and os.access(self.inbox,os.W_OK))

    def note_path(self,name):
        """Read one note the app wrote. Never follow links or leave the notes folder."""
        if not isinstance(name,str) or Path(name).name!=name or not safe_name(name) or name!=name.strip():
            raise ValueError('Unknown note.')
        for folder in (self.inbox,self.project):
            path=folder/(name+'.md')
            if path.is_file() and not path.is_symlink() and path.resolve().is_relative_to(self.vault.resolve()):
                return path
        raise ValueError('This note was moved or renamed. Open your notes folder to find it.')

    def read_note(self,name):
        path=self.note_path(name)
        if path.stat().st_size>262144:
            raise ValueError('This note is too large to show here. Open it in your notes folder.')
        return path.read_text(encoding='utf-8')

    @staticmethod
    def parse(text):
        s=json.loads(text)
        if isinstance(s,dict):
            s.setdefault('awards',{})
            s.setdefault('reading',{})
        if not isinstance(s,dict) or s.get('version')!=1 or not defaults().keys()<=s.keys():
            raise ValueError
        return s

    def read(self):
        if not self.path.exists():
            # A missing file with a good backup means progress was lost, not that the learner is new.
            # Starting empty here would overwrite that backup two saves later.
            backup=self.dir/'previous.json'
            if backup.exists():
                try:
                    return self.parse(backup.read_text(encoding='utf-8'))
                except (OSError,ValueError,AttributeError):
                    pass
            return defaults()
        try:
            return self.parse(self.path.read_text(encoding='utf-8'))
        except (ValueError,AttributeError) as err:
            raise ValueError('Progress could not be read. Run "python3 -B learn.py repair": it keeps the damaged file '
                             'and restores the last good save.') from err

    def repair(self):
        """Set a damaged progress file aside and restore the last good save. Never deletes anything."""
        with self.lock():
            try:
                self.read()
                return 'Progress is fine. Nothing to repair.'
            except ValueError:
                pass
            damaged=self.dir/('progress-damaged-'+now().strftime('%Y%m%d-%H%M%S')+'.json')
            os.replace(self.path,damaged)
            s=self.read()
            write_atomic(self.path,json.dumps(s,indent=2,ensure_ascii=False)+'\n')
            kept='The damaged file is kept as my-plan/data/'+damaged.name+'.'
            if s['entries'] or s['revision']:
                return 'Restored the last good save: '+str(len(s['entries']))+' sessions. The most recent change may be missing. '+kept
            return 'No earlier save could be read, so progress starts empty. Your session notes are unchanged. '+kept

    def public(self):
        s=self.read()
        recent=sorted(s['reviews'], key=lambda r:(r['day'],r['at']))[-1:]
        return dict(s,recentCoaching=self.read_coaching(recent[0]) if recent else {},today=now().date().isoformat(),current=current(s),vault=self.vault.name,
                    vaultOK=self.vault_ok(),hub=uri(self.kind,self.vault,self.hub_name),notesKind=self.kind,notesHub=self.hub_name,
                    caps=CAPS,zone=str(now().tzinfo))

    @contextmanager
    def lock(self):
        if self.dir.is_symlink() or self.path.is_symlink():
            raise ValueError('The tracker data must stay in the my-plan folder.')
        self.dir.mkdir(parents=True,exist_ok=True,mode=0o700)
        with (self.dir/'.lock').open('a') as handle:
            fcntl.flock(handle,fcntl.LOCK_EX)
            yield

    def note_title(self,base):
        if not self.vault_ok():
            raise ValueError('Your notes folder is unavailable. Check the notes setting in my-plan/settings.json.')
        names=set(vault_names(self.vault))
        title=base
        number=2
        while title.casefold() in names:
            title=f'{base} ({number})'
            number+=1
        return title

    def write_note(self,title,lines):
        target=self.inbox/(title+'.md')
        with target.open('x',encoding='utf-8') as f:
            f.write('\n'.join(lines))
            f.flush()
            os.fsync(f.fileno())

    def coaching(self,s,b,source):
        token,scores,fields,digest=voice.parse_card(b.get('card'))
        if any(r['digest']==digest for r in s['reviews']):
            return False
        key,entry,lesson=voice.resolve(s,token)
        dt=now()
        if source=='github' and b.get('written'):
            dt=min(dt,datetime.fromisoformat(b['written']).astimezone(zone()))
        day=dt.date().isoformat()
        title=self.note_title(day+' Voice - '+safe_name(lesson))
        record=uuid.uuid4().hex
        note=['---','type: learning','source: "[['+GUIDE+']]"','date: '+day,
              'tags: [voice-review]','lesson: '+key,'review_id: '+token,'record: '+record]
        note+=[n.lower()+': '+str(x or 'null') for n,x in zip(voice.SCALES,scores)]
        note+=['---','# '+title,'','[['+self.hub_name+']] · [['+GUIDE+']]'+(' · [['+entry['note']+']]' if entry else ''),'',
               ' · '.join(name+' '+(str(i)+'/5' if i else 'unobserved') for name,i in zip(voice.SCALES,scores)),'']
        for name,value in fields.items():
            note+=['## '+name,'',value,'']
        self.write_note(title,note)
        s['reviews'].append(dict(uid=record,digest=digest,token=token,key=key,title=lesson,
           day=day,at=dt.isoformat(timespec='seconds'),note=title,scores=scores,source=source))
        return True

    def read_coaching(self,record):
        # Only read our addressed coaching note. Obsidian edits remain the source of truth.
        name=record['note']
        if Path(name).name!=name or not re.fullmatch(r'\d{4}-\d\d-\d\d Voice - .+',name):
            return {}
        path=self.inbox/(name+'.md')
        if not path.exists() and self.kind=='obsidian' and self.vault_ok():
            for base,dirs,files in os.walk(self.vault,followlinks=False):
                dirs[:]=[d for d in dirs if d!='_Private' and not d.startswith('.') and not (Path(base)/d).is_symlink()]
                if path.name in files:
                    path=Path(base)/path.name
                    break
        try:
            if path.is_symlink() or self.inbox.is_symlink() or not path.resolve().is_relative_to(self.vault.resolve()) or path.stat().st_size>32768:
                return {}
            note=path.read_text(encoding='utf-8')
            if '\nrecord: '+record['uid']+'\n' not in note:
                return {}
            fields={}
            for label in voice.LABELS:
                m=re.search(r'^## '+label+r'\s*\n([^\n]+)',note,flags=re.M)
                if m: fields[label]=m[1].strip()[:360]
            return fields
        except (OSError,UnicodeError):
            return {}

    def report(self,s):
        if not s['reviews']:
            raise ValueError('Add your first voice review before saving a report.')
        day=now().date().isoformat()
        title=self.note_title(day+' Voice progress')
        note=['---','type: learning','date: '+day,'tags: [voice-report]','---','# '+title,'',
              '[['+self.hub_name+']] · [['+GUIDE+']]','','## What changed','',
              'Use repeat benchmarks for comparison. Lesson difficulty varies. Scores are coaching judgements on a 1 to 5 scale. Missing scores stay out of the comparison.','']
        for bench,label in [(True,'Same 90-second exercise'),(False,'Different lesson topics')]:
            a=sorted([r for r in s['reviews'] if (r['key']=='benchmark')==bench],key=lambda r:(r['day'],r['at']))
            note+=['## '+label,'']
            if not a:
                note+=['No reviews yet.','']
                continue
            note+=voice.report_rows(a)+['']
            if len(a)==1:
                note+=['Repeat the exercise to see change.','']
            for r in ([a[0],a[-1]] if len(a)>1 else a):
                note+=['- [['+r['note']+']]']
                fields=self.read_coaching(r)
                for k in ['Keep','Adjust','Gap','Drill']:
                    if fields.get(k): note+=['  - '+k+' · '+fields[k]]
            note+=['']
        note+=['## Review history','']+['- [['+r['note']+']]' for r in s['reviews']]
        note+=['','## My reflection','','Which habit changed how someone understood a decision? What should I keep practising?','']
        self.write_note(title,note)
        s['reports'].append(dict(note=title,day=day,count=len(s['reviews'])))

    def new_note(self,e,values,state):
        if not self.vault_ok():
            raise ValueError('Your notes folder is unavailable. Check the notes setting in my-plan/settings.json, then retry. Your session was not recorded.')
        title=self.note_title(e['day']+' Lesson - '+safe_name(e['title']))
        def field(key):
            return values[key].replace('\r\n','\n').strip()
        head=['---','type: learning','source: "[['+self.hub_name+']]"',
              'chapter: '+json.dumps(e['title'],ensure_ascii=False),
              'date: '+e['day'],'tags: [learning-compass]','session: '+e['key'],
              'mode: '+json.dumps(MODES[e['mode']][0]),'minutes: '+str(e['minutes']),
              'status: '+e['result'],'record: '+e['uid'],'---','# '+title,
              '', '[['+self.hub_name+']] · '+MODES[e['mode']][0]+' · '+str(e['minutes'])+' min','']
        parts=['## What I covered',field('did'),'','## Key ideas (in my own words)',field('idea'),
               '','## Questions and things I got wrong',field('question'),'','## Concepts to write up','']
        session=INDEX[e['key']]
        if e.get('practice'):
            parts+=['> [!info] Extra practice · original completion retained','']
        if e['key']!='quick':
            parts+=['[Open this exercise in your dashboard](http://127.0.0.1:'+str(DASHBOARD_PORT)+'/#lesson/'+e['key']+')','']
        for checkpoint in session.get('career',[]):
            target=COURSE['roles'].get(checkpoint['role'],{}).get('name',checkpoint['role'])
            parts+=['## Portfolio · '+target,'',checkpoint['proof'],'',
                    '[Review the role and evidence in your dashboard](http://127.0.0.1:'+str(DASHBOARD_PORT)+'/#path/roles/'+checkpoint['role']+')','']
        if session.get('verification'):
            if e.get('verified'):
                parts+=['> [!success] Result confirmed by learner','> '+session['verification'],'']
            else:
                parts+=['> [!note] Practice attempt','> The real result or cleanup still needs confirmation.','']
        if session.get('readings'):
            parts+=['## Session references','']
            for k in [k for k in session['readings'] if k in COURSE['resources']]:
                resource=COURSE['resources'][k]
                checked=' · reviewed' if k in state['reading'].get(e['key'],[]) else ''
                label=resource['title']
                if resource['url'].startswith('https://'):
                    label=label+' · '+resource['url']
                parts+=['- '+label+(' · '+resource['section'] if resource['section'] else '')+checked]
                parts+=['  - '+name+' · '+url for name,url in resource.get('links',[])]
            parts+=['']
        if session.get('credential'):
            course=BY_ID[session['credential']]
            part=course['ids'].index(e['key'])+1 if e['key'] in course['ids'] else 1
            parts+=['## Study path','',course['provider']+' · '+course['title']+' · Part '+str(part),'']
            parts.extend('- '+name+' · '+url for name,url in session.get('resourceLinks',[]))
            parts+=['']
        if field('evidence'):
            parts.extend(['## Evidence',field('evidence'),''])
        parts.extend(['## Next',('- [ ] '+field('next')) if field('next') else '',''])
        parts+=['> [!tip]- Review out loud','> Open [['+GUIDE+']] or paste the following prompt into a new voice chat.','>']
        parts+=['> ~~~text']+['> '+line for line in voice.phone_prompt({'entries':[e]},voice.token_for(e)).splitlines()]+['> ~~~','']
        self.write_note(title,head+parts)
        e['note']=title

    def record(self,s,b):
        key=choice(b.get('key'),INDEX)
        lesson=INDEX[key]
        work=lesson['kind']=='work'
        quick=key=='quick'
        minutes=integer(b.get('minutes'),1,1440)
        title=text(b.get('title',''),120) if quick else lesson['title']
        if not safe_name(title):
            raise ValueError('Give your session a short title.')
        mode=choice(b.get('mode','B'),['A','B','C','R','H']) if quick else lesson['mode']
        dt=now()
        day=date.fromisoformat(text(b.get('day',dt.date().isoformat()),10))
        if day>dt.date():
            raise ValueError('Pick today or an earlier date.')
        result='done' if quick else choice(b.get('result'),['done','partial'])
        if result=='done' and lesson.get('verification') and b.get('verified') is not True:
            raise ValueError('Confirm what you deployed and verified, or save this attempt to continue later.')
        values={k:text(b.get(k,'')) for k in NOTE_FIELDS}
        if work and any(values.values()):
            raise ValueError('Work slots store time only. Keep work details on your work device.')
        if not work and not any(values.values()):
            raise ValueError('Add one sentence about what you tried or learned.')
        if b.get('again') is not True:
            # The same lesson, day, minutes and result again within 30 minutes is almost always a repeated command.
            for old in reversed(s['entries'][-20:]):
                try:
                    recent=(dt-datetime.fromisoformat(old['at'])).total_seconds()<1800
                except (KeyError,TypeError,ValueError):
                    recent=False
                if (recent and old['key']==key and old['day']==day.isoformat() and old['minutes']==minutes
                        and old['result']==result and (not quick or old['title']==title)):
                    raise ValueError('Already logged: '+title+', '+str(minutes)+' minutes, a few minutes ago, so this looks like a repeat. '
                                     'To record another sitting, ask your assistant to log it with --again.')
        e=dict(uid=uuid.uuid4().hex,key=key,day=day.isoformat(),at=dt.isoformat(timespec='seconds'),
               kind=lesson['kind'],mode=mode,title=title,minutes=minutes,result=result,note=None)
        # A refresher adds time and evidence without displacing a learner's place.
        # Reopen is the explicit action for starting the lesson again.
        revisiting = not quick and s['status'].get(key)=='done'
        if not quick:
            e['previousStatus']=s['status'].get(key,'open')
            e['previousPin']=s['pin']
        if revisiting:
            e['practice']=True
        if lesson.get('verification') and result=='done':
            e['verified']=True
        if not work:
            if values['evidence'] and lesson.get('career'):
                e['hasEvidence']=True
            self.new_note(e,values,s)
        if not quick and not revisiting:
            s['status'][key]=result
            if result=='partial':
                s['pin']=key
            elif s['pin']==key:
                s['pin']=None
        s['entries'].append(e)

    def rate(self,s,b):
        i=integer(b.get('area'),1,len(COURSE['skills']))
        cap=integer(b.get('cap'),0,4)
        if COURSE['skills'][i-1]['scores'][cap]=='n/a':
            raise ValueError('This dimension does not apply to that area.')
        ref=text(b.get('reference',''),300)
        tag=choice(b.get('tag'),['S','I','E'])
        level=integer(b.get('level'),1,5)
        if tag=='E' and not ref:
            raise ValueError('Cite the observed attempt, test or review.')
        if COURSE['skills'][i-1].get('evidence') is False and tag=='E':
            raise ValueError('This area is self-rated only. Keep workplace details off this computer.')
        if COURSE['skills'][i-1].get('evidence') is False and ref:
            raise ValueError('This area is self-rated only. Use a self-rating without a reference here.')
        s['ratings'].append(dict(area=i,cap=cap,level=level,tag=tag,reference=ref,day=now().date().isoformat()))

    def change(self,b,source='manual'):
        if not isinstance(b,dict):
            raise ValueError('Expected a single change.')
        with self.lock():
            s=self.read()
            if b.get('revision',s['revision'])!=s['revision']:
                raise Stale('Another window or your assistant saved a change. Refresh your data and try again.')
            action=b.get('action')
            if action=='log':
                self.record(s,b)
            elif action=='voice':
                if not self.coaching(s,b,source):
                    if source=='manual':
                        raise ValueError('This exact review is already in your notes.')
                    return self.public()
            elif action=='report':
                self.report(s)
            elif action=='reading':
                key=choice(b.get('key'),INDEX)
                code=choice(b.get('code'),INDEX[key].get('readings',[]))
                items=s['reading'].setdefault(key,[])
                if type(b.get('done')) is not bool:
                    raise ValueError('Choose read or unread.')
                if b['done'] and code not in items:
                    items.append(code)
                elif not b['done'] and code in items:
                    items.remove(code)
            elif action=='module':
                key=choice(b.get('key'),MODULES)
                if type(b.get('done')) is not bool:
                    raise ValueError('Choose done or open.')
                s['status'][key]='done' if b['done'] else 'open'
                if key==s['pin'] and b['done']:
                    s['pin']=None
            elif action=='award':
                item=choice(b.get('key'),BY_ID)
                status=choice(b.get('status'),['planned','received','later','studying'])
                if BY_ID[item].get('accessOnly') and status=='received':
                    raise ValueError('This entry tracks access only.')
                dt=now().date()
                day=date.fromisoformat(text(b.get('day') or dt.isoformat(),10))
                if day>dt and status=='received':
                    raise ValueError('Use the date you received it.')
                s['awards'][item]=dict(status=status,day=day.isoformat())
            elif action=='skill':
                self.rate(s,b)
            elif action=='settings':
                s['route']=choice(b.get('route',s['route']),COURSE['routes'])
                s['target']=integer(b.get('target',s['target']),0,3600)
                s['stretch']=integer(b.get('stretch',s['stretch']),s['target'],3600)
                if 'share' in b:
                    if type(b['share']) is not bool:
                        raise ValueError('Choose whether to sync.')
                    s['share']=b['share']
                if b.get('clearPin'):
                    s['pin']=None
            elif action in ('pin','skip','reopen','check'):
                key=choice(b.get('key'),INDEX)
                if key=='quick':
                    raise ValueError('Choose a scheduled session.')
                if action=='check':
                    done=b.get('done')
                    if not isinstance(done,list) or len(done)>10:
                        raise ValueError('Invalid steps.')
                    options=len(INDEX[key].get('steps',[]))
                    s['checks'][key]=sorted({integer(i,0,options-1) for i in done})
                elif action=='pin':
                    s['pin']=key
                else:
                    s['status'][key]='skipped' if action=='skip' else 'open'
                    if s['pin']==key:
                        s['pin']=None
            elif action=='lab':
                def complete(v):
                    return len(v)==len(REQUESTS) and all(v)
                if ('labels' in b and b['labels']!=s['lab'].get('labels')
                        and any(complete(s['lab'].get(k,[])) for k in ('rules','model'))):
                    raise ValueError('Clear predictions before editing ground truth.')
                if any(k in b for k in ('model','rules')) and not complete(s['lab'].get('labels',[])):
                    raise ValueError('Label the messages before entering predictions.')
                for name in ('labels','model','rules'):
                    if name not in b:
                        continue
                    items=b[name]
                    if not isinstance(items,list) or len(items)!=len(REQUESTS):
                        raise ValueError('Give one label per message.')
                    if name!='labels' and any(items) and not all(items):
                        raise ValueError('Provide the full set of predictions.')
                    s['lab'][name]=[choice(label,CATEGORIES+['']) for label in items]
            elif action=='undo':
                if not s['entries'] or b.get('uid')!=s['entries'][-1]['uid']:
                    raise ValueError('Only the latest session can be undone.')
                last=s['entries'].pop()
                if 'previousStatus' in last:
                    k=last['key']
                    if not last.get('practice') and s['status'].get(k)==last['result']:
                        s['status'][k]=last['previousStatus']
                        auto_pin=k if last['result']=='partial' else (None if last['previousPin']==k else last['previousPin'])
                        if s['pin']==auto_pin:
                            s['pin']=last['previousPin']
                elif last['key']!='quick':
                    prev=next((e for e in reversed(s['entries']) if e['key']==last['key']),None)
                    s['status'][last['key']]=prev['result'] if prev else 'open'
                    s['pin']=last['key']
            else:
                raise ValueError('Unknown change.')
            s['revision']+=1
            try:
                if self.path.exists():
                    write_atomic(self.dir/'previous.json',self.path.read_text(encoding='utf-8'))
                write_atomic(self.path,json.dumps(s,indent=2,ensure_ascii=False)+'\n')
            except OSError as err:
                if action in ('voice','report') or (action=='log' and s['entries'][-1]['note']):
                    raise ValueError('Note saved, but progress failed. Keep the note and reconcile it before retrying.') from err
                raise
            return self.public()
