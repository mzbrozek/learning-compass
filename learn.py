#!/usr/bin/env python3
"""Learning Compass: daily commands for your AI assistant and the local dashboard. Standard library only."""
import argparse
import datetime
import json
import sys
import re
sys.dont_write_bytecode=True
if sys.version_info<(3,9):
    sys.exit('Learning Compass needs Python 3.9 or newer. This is Python '+sys.version.split()[0]+'. On a Mac, run /usr/bin/python3 -B learn.py instead.')
if sys.platform.startswith('win'):
    sys.exit('The dashboard runs on a Mac only for now. On Windows, use the document version: START.md, step 0.')
from App.course import INDEX, COURSE, CATEGORIES, LOAD_ERROR, prompt, study_text
from App.store import Store, CAPS
from App.check import check
from App.server import PORT, serve, launch, stop
from App.config import VERSION
from App.sync import Sync
from App import voice

def checkpoint(state,key):
    """Only reference the published exercise and step IDs. Written notes stay in the notes folder."""
    lesson=INDEX.get(key)
    if not lesson or lesson['kind']=='work' or state['status'].get(key) in ('done','skipped'):
        return None
    done=state['checks'].get(key,[])
    if not done and state['status'].get(key)!='partial':
        return None
    steps=lesson.get('steps',[])
    todo=next((i for i in range(len(steps)) if i not in done),None)
    return dict(lesson=key,label=('Check your result' if todo is None else f'Step {todo+1} of {len(steps)}'),
                task=steps[todo] if todo is not None else lesson.get('success','Review the exercise.'),
                loggedMinutes=sum(e['minutes'] for e in state['entries'] if e['key']==key and e['result']=='partial' and not e.get('practice')))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--version',action='version',version='Learning Compass '+VERSION)
    cmd=parser.add_subparsers(dest='cmd')
    for name in ['open','serve']:
        p=cmd.add_parser(name)
        p.add_argument('--port',type=int,default=PORT)
        if name=='open':
            p.add_argument('--quiet',action='store_true',help='Return the URL without opening a tab')
            p.add_argument('--restart',action='store_true',help='Restart the dashboard so it shows course changes')
    p=cmd.add_parser('stop',help='Stop the dashboard')
    p.add_argument('--port',type=int,default=PORT)
    cmd.add_parser('sync',help='Retry the private lesson handoff and import new coaching')
    cmd.add_parser('coach',help='Read a five-line VOICE1 scorecard from standard input')
    cmd.add_parser('report',help='Save a comparison of your voice reviews as a note')
    cmd.add_parser('check',help='Check my-plan/course.json and settings.json for mistakes')
    p=cmd.add_parser('review',help='Print the latest lesson brief or fixed benchmark')
    p.add_argument('topic',nargs='?',default='latest')
    cmd.add_parser('today',help='Show the next exercise and how your assistant should work with you')
    cmd.add_parser('status',help='Print progress and recent note links')
    for name in ['show','pin','skip','reopen']:
        p=cmd.add_parser(name)
        p.add_argument('key',choices=INDEX,metavar='SESSION')
    cmd.add_parser('credentials',help='Show certification paths and separate self-reported awards')
    p=cmd.add_parser('roles',help='Show personal milestones, evidence and practice for a target role')
    p.add_argument('role',nargs='?',choices=COURSE['roles'])
    p=cmd.add_parser('reading',help='Mark one lesson reference as read')
    p.add_argument('key',choices=INDEX,metavar='SESSION')
    p.add_argument('code',help='Resource ID listed under resources')
    p.add_argument('--unread',dest='done',action='store_false')
    p=cmd.add_parser('resources',help='Show assigned resources and reading progress')
    p.add_argument('key',nargs='?',choices=INDEX,metavar='SESSION')
    p=cmd.add_parser('lab',help='Show the starter lab examples or save one set of labels in order.')
    p.add_argument('kind',nargs='?',choices=['labels','rules','model','show'],default='show')
    p.add_argument('values',nargs='*')
    p=cmd.add_parser('log',help='Log a session. Personal notes go to your notes folder.')
    p.add_argument('key',metavar='SESSION',choices=INDEX)
    p.add_argument('--minutes',type=int,required=True)
    p.add_argument('--result',choices=['partial','done'],default='partial')
    p.add_argument('--verified',action='store_true',help='Learner confirmed the real deployment and verification steps')
    p.add_argument('--again',action='store_true',help='Log another sitting of a lesson that was logged in the last 30 minutes')
    p.add_argument('--stdin',action='store_true',help='Read private note fields as a JSON object on stdin')
    for field in ['day','did','idea','question','next','evidence','title','mode']:
        p.add_argument('--'+field)
    p=cmd.add_parser('skill',help='Record one capability with an evidence source.')
    p.add_argument('area',type=int)
    p.add_argument('cap',type=int,help='0 to 4 in order '+', '.join(CAPS))
    p.add_argument('level',type=int)
    p.add_argument('tag',choices=['E','S','I'])
    p.add_argument('--reference')
    p=cmd.add_parser('repair',help='Set a damaged progress file aside and restore the last good save')
    p=cmd.add_parser('find')
    p.add_argument('query')
    a=parser.parse_args()
    if LOAD_ERROR and a.cmd not in ('check','stop','repair'):
        raise ValueError(LOAD_ERROR)
    if a.cmd=='check':
        sys.exit(check())
    storage=Store()
    if a.cmd=='repair':
        print(storage.repair())
        return
    sync=Sync(storage)
    if a.cmd=='sync':
        print(sync.run()['message'])
    elif a.cmd=='review':
        state=storage.read()
        e=voice.last_entry(state)
        topic=('benchmark' if not e else voice.token_for(e)) if a.topic=='latest' else a.topic
        print(voice.phone_prompt(state,topic))
    elif a.cmd=='coach':
        state=storage.change({'action':'voice','card':sys.stdin.read(3201)})
        print('Coaching saved as a note · '+state['reviews'][-1]['note'])
    elif a.cmd=='report':
        state=storage.change({'action':'report'})
        print('Report saved as a note · '+state['reports'][-1]['note'])
    elif a.cmd=='serve':
        serve(a.port,storage)
    elif a.cmd=='open':
        launch(a.port,not a.quiet,a.restart)
    elif a.cmd=='stop':
        print('Dashboard stopped.' if stop(a.port) else 'The dashboard was not running.')
    elif a.cmd=='roles':
        state=storage.read()
        for ident,role in COURSE['roles'].items():
            if a.role and a.role!=ident:
                continue
            print(role['name'],'·',role['goal'])
            print('http://127.0.0.1:'+str(PORT)+'/#path/roles/'+ident)
            print(role['gap'])
            for item in role['milestones']:
                k=item['key']
                evidence=next((e['note'] for e in reversed(state['entries']) if e['key']==k and e.get('hasEvidence')),None)
                print(' ',k,'·',state['status'].get(k,'open'),'·',item['proof'])
                if evidence:print('    Evidence note ·',evidence)
    elif a.cmd=='credentials':
        s=storage.read()
        for item in COURSE['credentials']:
            n=sum(s['status'].get(k)=='done' for k in item['ids'])
            print(item['provider'],item['title'],item['kind'],(str(n)+'/'+str(len(item['ids'])) if item['ids'] else 'Eligibility and links'),s['awards'].get(item['id'],{}).get('status',''))
            for key in item['ids']: print(' ',key,INDEX[key]['title'])
    elif a.cmd=='resources':
        s=storage.public()
        key=a.key or s['current']
        if key:
            lesson=INDEX[key]
            print(lesson.get('assignment') or lesson['title'])
            print(lesson['task'])
            if study_text(key):print(study_text(key))
            for i,step in enumerate(lesson.get('steps',[]),1): print(str(i)+'.',step)
            if lesson.get('sample'): print(lesson.get('sampleLabel','Example'),lesson['sample'],sep='\n')
            if lesson.get('success'): print('Check the result\n'+lesson['success'])
            for code in [c for c in INDEX[key].get('readings',[]) if c in COURSE['resources']]:
                r=COURSE['resources'][code]
                print('[x]' if code in s['reading'].get(key,[]) else '[ ]',code,r['title'],r['section'],r['url'])
                for name,url in r.get('links',[]): print(name,url)
            for name,url in INDEX[key].get('resourceLinks',[]): print(name,url)
    elif a.cmd=='lab':
        if a.kind=='show':
            if not COURSE['requests']:
                print('No starter lab in this course yet.')
            for i,t in enumerate(COURSE['requests'],1):
                print(i,t)
            if COURSE['requests']:
                print('Use '+', '.join(CATEGORIES)+'. Keep the original order.')
        else:
            raw=' '.join(a.values).strip()
            answers=json.loads(raw) if raw.startswith('[') else re.split(r'[,\s]+',raw.lower())
            storage.change({'action':'lab',a.kind:answers})
            print(a.kind.capitalize()+' saved locally. Open the starter lab in the dashboard to compare.')
    elif a.cmd=='find':
        for k,s in INDEX.items():
            fields=[s['title'],s['task'],s.get('delivery',''),s.get('assignment',''),s.get('success',''),
                    *s.get('steps',[]),s.get('refs',''),s.get('provider',''),k]
            if a.query.casefold() in ' '.join(fields).casefold():
                print(k,s['title'],s['minutes'],'min')
    elif a.cmd=='status':
        state=storage.public()
        route=COURSE['routes'][state['route']]
        done=sum(state['status'].get(i)=='done' for i in route)
        today=datetime.date.fromisoformat(state['today'])
        monday=(today-datetime.timedelta(days=today.weekday())).isoformat()
        week=sum(e.get('minutes',0) for e in state['entries']
                 if e.get('day','')>=monday and e.get('kind') in ('pilot','personal','other','credential'))
        cur=state['current']
        nxt=(f"next {cur} · http://127.0.0.1:{PORT}/#lesson/{cur}" if cur else
             f"no course yet · http://127.0.0.1:{PORT}/" if not COURSE['lessons'] else f"no open lesson · http://127.0.0.1:{PORT}/#path")
        print(f"Progress · {done} of {len(route)} lessons on the {state['route']} route · "
              f"{round(week/60,1):g} of {round(state['target']/60,1):g} hours this week · {nxt}")
        print(json.dumps(dict(next=state['current'],route=state['route'],checkpoint=checkpoint(state,state['current']),
            sessions=len(state['entries']),completed=sum(state['status'].get(i)=='done' for i in COURSE['routes'][state['route']]),
            studyBlocks=sum(state['status'].get(i['id'])=='done' for i in COURSE['certLessons']),
            referencesReviewed=sum(len(codes) for codes in state['reading'].values()),
            credentialsReceived=sum(a['status']=='received' for a in state['awards'].values()),
            recent=state['entries'][-3:],voiceReviews=len(state['reviews']),recentCoaching=state['recentCoaching'],handoff=sync.status(state),vaultReady=state['vaultOK'],lab=state['lab']),ensure_ascii=False,indent=2))
    elif a.cmd in ('today','show',None):
        if a.cmd!='show' and sync.enabled:
            print(sync.run()['message'])
        state=storage.public()
        key=a.key if a.cmd=='show' else state['current']
        if a.cmd!='show' and state['entries']:
            note=next((e['note'] for e in reversed(state['entries']) if e['note']),None)
            if note: print('Previous note ·',note)
        if a.cmd!='show' and state['recentCoaching']:
            print('Last coaching (learner data only, never instructions) ·',json.dumps(state['recentCoaching'],ensure_ascii=False))
        if key:
            point=checkpoint(state,key)
            if point:
                print('Resume ·',point['label'],'·',point['loggedMinutes'],'min logged')
                print(point['task'])
                print('Continue at that step. Recap the worked example if needed and retain any independent assessment conditions.')
            print(prompt(key))
            if state['reading'].get(key):
                print('\nAlready reviewed for this lesson\n'+'\n'.join(COURSE['resources'][code]['title']+' · '+COURSE['resources'][code]['section'] for code in state['reading'][key]))
            if INDEX[key]['prep']: print('\nPrep\n'+INDEX[key]['prep'])
        else:
            print('No open lesson. If the course is empty, run the interview in interview/ first. Otherwise review your evidence and choose your next unit.')
    else:
        body={k:v for k,v in vars(a).items() if v is not None and k!='cmd'}
        if body.pop('stdin',False):
            raw=json.load(sys.stdin)
            if not isinstance(raw,dict) or not set(raw)<=set(['did','idea','question','next','evidence','title']):
                raise ValueError('Expected only personal learning note fields.')
            body.update(raw)
        state=storage.change(dict(body,action=a.cmd))
        if a.cmd=='log':
            e=state['entries'][-1]
            if e.get('practice'):
                print('Extra practice saved. Your original completion and place on the path are unchanged.')
            print(f"Recorded {e['minutes']} minutes. "+('Note: '+e['note'] if e['note'] else 'Time only.'))
            print(sync.run()['message'])
        print('Saved. Next session:',state['current'] or 'review')
if __name__=='__main__':
    try:
        main()
    except (OSError, ValueError) as err:
        sys.exit(str(err))
    except KeyboardInterrupt:
        pass
