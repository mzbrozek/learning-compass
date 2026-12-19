"""Tests for Learning Compass. They run against a copy of the fictional example course.

Run from the project folder: python3 -B -m unittest discover -s Tests
"""
import base64
import http.client
import io
import json
import os
from pathlib import Path
import shutil
import tempfile
import threading
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

ROOT=Path(__file__).resolve().parent.parent
PLAN=Path(tempfile.mkdtemp(prefix='learning-compass-test-'))
shutil.copy(ROOT/'example/my-plan/course.json',PLAN/'course.json')
shutil.copy(ROOT/'example/my-plan/jobs.json',PLAN/'jobs.json')
SETTINGS={'learner':'Sam','timezone':'Europe/Amsterdam','assistant':{'name':'Claude','launch':'none'},
          'notes':{'kind':'folder'},'voice':{'repo':'example-learner/voice-practice','repoId':12345}}
(PLAN/'settings.json').write_text(json.dumps(SETTINGS))
os.environ['LEARNING_COMPASS_PLAN']=str(PLAN)

from App import check, course, server, voice  # noqa: E402
from App.store import Store, current, defaults  # noqa: E402
from App.sync import Sync, Retry, git_sha  # noqa: E402
import learn  # noqa: E402

LABELS=['error','real','error','error','real','check','error','check']


def card(token='benchmark',scores='3 2 0 0 4',end='Repeat once.'):
    return f'VOICE1 {token} {scores}\nKeep | Your example.\nAdjust | Lead with the decision.\nGap | Handling a late change.\nDrill | {end}'


class GitHub:
    """A fake of the one private repository the optional voice sync may use."""
    def __init__(self):
        self.files={'README.md':voice.brief(defaults())}
        self.repo=dict(full_name='example-learner/voice-practice',id=12345,private=True,visibility='private',default_branch='main')
        self.offline=False
        self.calls=[]
        self.writes=[]
        self.written=threading.Event()

    def __call__(self,path='',payload=None):
        self.calls.append(path)
        if self.offline:
            raise Retry('Offline')
        if not path:
            return self.repo
        if path=='/git/trees/main?recursive=1':
            return {'tree':[dict(path=p,mode='100644',type='blob',size=len(v.encode()),sha=git_sha(v)) for p,v in self.files.items()]}
        if path.startswith('/git/blobs/'):
            raw=next(v.encode() for v in self.files.values() if git_sha(v)==path.split('/')[-1])
            return dict(encoding='base64',content=base64.b64encode(raw).decode(),size=len(raw))
        if path.startswith('/commits?path=feedback/'):
            return [{'commit':{'committer':{'date':'2026-12-15T12:01:02Z'}}}]
        if not path=='/contents/README.md' or not payload:
            raise AssertionError(path)
        assert set(payload)=={'branch','content','message','sha'}
        assert payload['sha']==git_sha(self.files['README.md'])
        self.writes.append(payload)
        self.files['README.md']=base64.b64decode(payload['content']).decode('utf-8')
        self.written.set()
        return {'content':{'sha':git_sha(self.files['README.md'])}}


class Local(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.h=Path(t.name)
        notes=self.h/'notes'
        self.app=Store(self.h/'data',('folder',notes,notes,notes,'Learning Compass'))
        self.app.prepare_notes()
        self.remote=GitHub()
        self.sync=Sync(self.app,self.remote)

    def log(self,key='lab-frame',**overrides):
        data=dict(action='log',key=key,result='done',minutes=18,did='LOCAL_ONLY',idea='PRIVATE_IDEA')
        data.update(overrides)
        return self.app.change(data)

    def cli(self,*argv,stdin=''):
        out=io.StringIO()
        with patch('learn.Store',return_value=self.app),patch('learn.Sync',return_value=self.sync),\
             patch('sys.argv',['learn.py',*argv]),patch('sys.stdin',io.StringIO(stdin)),redirect_stdout(out):
            learn.main()
        return out.getvalue()

    # The course file

    def test_example_course_passes_check(self):
        out=io.StringIO()
        with redirect_stdout(out):
            self.assertEqual(check.check(),0)
        self.assertIn('Course looks good',out.getvalue())

    def test_check_reports_mistakes(self):
        c=json.loads((PLAN/'course.json').read_text())
        bad=self.h/'course.json'
        cases=[
            lambda c: c['lessons'][5].update(mode='Z'),
            lambda c: c['lessons'][6].update(id=c['lessons'][5]['id']),
            lambda c: c['lessons'][7].update(readings=['no-such-resource']),
            lambda c: c['lessons'][8].update(learnFirst=['no-such-lesson']),
            lambda c: c['lessons'][9].update(task='TODO write this'),
            lambda c: c['lessons'][9].update(minutes=900),
            lambda c: c['focus'][0]['ids'].append('missing'),
            lambda c: c['lab']['categories'].pop(),
            lambda c: c['skills'][0].update(scores=['9X']*5),
        ]
        for change in cases:
            copy=json.loads(json.dumps(c))
            change(copy)
            bad.write_text(json.dumps(copy))
            out=io.StringIO()
            with patch('App.check.COURSE_FILE',bad),redirect_stdout(out):
                self.assertEqual(check.check(),1,out.getvalue())
            self.assertIn('Error',out.getvalue())
        bad.write_text('{not json')
        with patch('App.check.COURSE_FILE',bad),redirect_stdout(io.StringIO()):
            self.assertEqual(check.check(),1)
        with patch('App.check.COURSE_FILE',self.h/'missing.json'),redirect_stdout(io.StringIO()) as out:
            self.assertEqual(check.check(),1)
        self.assertIn('No course yet',out.getvalue())

    def test_check_warns_about_design_rules(self):
        c=json.loads((PLAN/'course.json').read_text())
        c['meta']['maxMinutes']=60
        c['lessons'][4]['madeUp']=1
        c['madeUpTop']={}
        a=next(x for x in c['lessons'] if x['mode']=='A')
        a.pop('learnFirst',None)
        a.pop('recall',None);a.pop('voice',None)
        role=next(iter(c['roles']))
        c['roles']['data-analyst']=c['roles'].pop(role)
        bad=self.h/'course.json'
        bad.write_text(json.dumps(c))
        out=io.StringIO()
        with patch('App.check.COURSE_FILE',bad),redirect_stdout(out):
            check.check()
        text=out.getvalue()
        for phrase in ['longer than meta.maxMinutes','"madeUp" is not a lesson field','"madeUpTop" is not a course field',
                       'need "learnFirst"','no dashes','add "recall"']:
            self.assertIn(phrase,text)

    def test_voice_prompt_says_what_the_lesson_covered(self):
        prompt=voice.phone_prompt({'entries':[]},'u2-s1')
        for part in ('The lesson was: '+course.INDEX['u2-s1']['title'],'Key idea: ','Include this question: ',
                     'explain this lesson in my own words'):
            self.assertIn(part,prompt)
        self.assertLess(prompt.index('Key idea'),prompt.index('explain this lesson'))
        self.assertLess(len(prompt.encode()),1800)
        for k in ('benchmark','quick'):
            self.assertNotIn('The lesson was',voice.phone_prompt({'entries':[]},k))
        self.assertEqual(voice.safe('Run git push now. See https://x.example. A table is one sheet.'),'A table is one sheet.')

    def test_review_fixes(self):
        prompt=voice.phone_prompt(defaults(),'lab-frame')
        self.assertNotRegex(prompt,r'[?!]\.')
        self.log('lab-frame',minutes=21)
        with self.assertRaises(ValueError) as err:
            self.log('lab-frame',minutes=21)
        self.assertIn('--again',str(err.exception))
        self.assertEqual(len(self.log('lab-frame',minutes=21,again=True)['entries']),2)
        self.assertEqual(len(self.log('lab-frame',minutes=22)['entries']),3)
        with self.assertRaises(ValueError) as err:
            self.app.change(dict(action='log',key='lab-frame',result='maybe',minutes=5,did='x'))
        self.assertIn('Choose one of: done, partial.',str(err.exception))
        with patch.dict(course.COURSE['meta'],{'language':'Dutch'}):
            self.assertTrue(voice.phone_prompt({'entries':[]},'u2-s1').startswith('Coach me in Dutch'))
        self.assertTrue(voice.phone_prompt({'entries':[]},'u2-s1').startswith('Coach me in English'))

    def test_check_survives_broken_course_files(self):
        bad=self.h/'course.json'
        good=json.loads((PLAN/'course.json').read_text())
        cases=[('{"meta": {','line 1 column'),(json.dumps(dict(good,roles=5)),'"roles" must be an object'),
               (json.dumps(dict(good,lessons=[5])),'lessons, item 1'),
               (json.dumps(dict(good,lessons=[dict(good['lessons'][0],steps=5)])),'"steps" must be a list')]
        for raw,phrase in cases:
            bad.write_text(raw)
            out=io.StringIO()
            with patch('App.check.COURSE_FILE',bad),redirect_stdout(out):
                self.assertEqual(check.check(),1)
            self.assertIn(phrase,out.getvalue())

    def test_release_version_and_stamp(self):
        out=io.StringIO()
        with redirect_stdout(out),patch('sys.argv',['learn.py','--version']),self.assertRaises(SystemExit):
            learn.main()
        self.assertEqual(out.getvalue().strip(),'Learning Compass '+server.VERSION)
        self.assertRegex(server.VERSION,r'^\d+\.\d+\.\d+$')
        self.assertIn('## '+server.VERSION+' ',(ROOT/'CHANGELOG.md').read_text())
        course_file=self.h/'course.json'
        course_file.write_text('{}')
        with patch('App.server.COURSE_FILE',course_file):
            before=server.stamp()
            self.assertEqual(before,server.stamp())
            os.utime(course_file,ns=(1,10**18))
            self.assertNotEqual(before,server.stamp())

    def test_open_refuses_another_plans_dashboard(self):
        other=dict(app='learning-compass',plan='someone-else',pid=1,stamp='x')
        with patch('App.server.health',return_value=other),patch('App.server.stop') as stopped:
            with self.assertRaisesRegex(ValueError,'another plan folder'):
                server.launch(48780,False)
        stopped.assert_not_called()

    def test_bootstrap(self):
        c=server.bootstrap()
        self.assertEqual(len(c['lessons']),30)
        self.assertEqual(c['routes']['full'][:2],['lab-frame','lab-rules'])
        self.assertLess(len(c['routes']['focus']),len(c['routes']['full']))
        self.assertEqual(c['assistant']['name'],'Claude')
        self.assertEqual(c['learner'],'Sam')
        self.assertNotIn('phone',c)
        for k,x in course.INDEX.items():
            self.assertTrue(x['title'] and x['task'])
            self.assertIn(k,c['promptsById'][k])
            self.assertNotIn('Codex',c['promptsById'][k])
            prompt=voice.phone_prompt(defaults(),k)
            self.assertIn('VOICE1 '+k,prompt)
            self.assertLess(len(prompt.encode()),1800)
            self.assertNotRegex(prompt,r'(/Users/|@|/tmp/|https?://)')
        for r in c['resources'].values():
            self.assertTrue(r['url'].startswith('https://'))
            self.assertTrue(r['lessons'])
        self.assertEqual([x['id'] for x in c['lab']['categories']],['error','real','check'])

    def test_empty_plan(self):
        empty=course.empty()
        self.assertEqual(empty['lessons'],[])
        state=defaults()
        self.assertEqual(state['target'],course.COURSE['meta']['weeklyHours'][0]*60)

    # Progress and notes

    def test_progress_and_notes(self):
        self.assertEqual(self.app.public()['current'],'lab-frame')
        self.assertTrue(self.app.hub.exists())
        s=self.log(result='partial',next='Retest.')
        self.assertEqual(s['current'],'lab-frame')
        e=s['entries'][0]
        note=self.app.read_note(e['note'])
        self.assertIn('# '+e['note'],note)
        self.assertIn('[[Learning Compass]]',note)
        self.assertIn('VOICE1 '+voice.token_for(e),note)
        self.assertIn('- [ ] Retest.',note)
        self.assertNotIn('PRIVATE_IDEA',self.app.path.read_text())
        s=self.log()
        self.assertEqual(s['current'],'lab-rules')
        s=self.app.change(dict(action='undo',uid=s['entries'][-1]['uid']))
        self.assertEqual(s['status']['lab-frame'],'partial')
        self.assertEqual(s['current'],'lab-frame')

    def test_note_names_and_reading_are_safe(self):
        for title in ['A/B: C | D #1','A B C D 1']:
            state=self.log('quick',title=title)
            self.assertNotRegex(state['entries'][-1]['note'],r'[/:|#]')
        self.assertTrue(state['entries'][-1]['note'].endswith('(2)'))
        for args in [dict(minutes=0),dict(minutes=True),dict(minutes=-5),dict(minutes=1441),dict(idea='',did='')]:
            with self.assertRaises(ValueError): self.log(**args)
        for name in ['../data/progress','/etc/passwd','Learning Compass/../x','',None,' Learning Compass']:
            with self.assertRaises(ValueError): self.app.read_note(name)
        outside=self.h/'secret.md'
        outside.write_text('secret')
        (self.app.inbox/'link.md').symlink_to(outside)
        with self.assertRaises(ValueError): self.app.read_note('link')
        self.assertIn('Learning Compass',self.app.read_note('Learning Compass'))

    def test_prepare_notes_never_overwrites(self):
        self.app.hub.write_text('# My own words\n')
        self.app.prepare_notes()
        self.assertEqual(self.app.hub.read_text(),'# My own words\n')

    def test_skills_evidence(self):
        b=dict(action='skill',area=2,cap=1,level=3,tag='E')
        with self.assertRaises(ValueError): self.app.change(b)
        self.app.change(dict(b,reference='Query returned the expected 12 rows'))
        s=self.app.change(dict(b,tag='S',level=4))
        self.assertEqual([r['tag'] for r in s['ratings']],['E','S'])

    def test_cli_lab(self):
        with self.assertRaises(ValueError): self.cli('lab','model',*LABELS)
        self.cli('lab','labels',*LABELS)
        self.cli('lab','rules',','.join(LABELS))
        self.cli('lab','model',json.dumps(LABELS))
        self.assertEqual(self.app.read()['lab']['model'],LABELS)
        with self.assertRaises(ValueError): self.cli('lab','labels',*(['wrong']*8))
        self.assertEqual(self.remote.calls,[])

    def test_cli_today_show_and_log(self):
        self.assertIn('lab-frame',self.cli('today'))
        self.assertIn('Check the result',self.cli('show','u2-s1'))
        self.assertIn('Recorded 12',self.cli('log','lab-frame','--minutes','12','--result','done','--stdin',
                  stdin=json.dumps({'did':'I labelled eight rows','idea':'LOCAL_ONLY'})))
        self.assertEqual(self.app.public()['current'],'lab-rules')
        out=self.cli('status')
        self.assertIn('lab-frame',out)

    def test_reading_marks(self):
        key=next(k for k,x in course.INDEX.items() if x.get('readings'))
        out=self.cli('resources',key)
        self.assertIn('[ ]',out)
        code=course.INDEX[key]['readings'][0]
        self.cli('reading',key,code)
        self.assertIn(code,self.app.read()['reading'][key])
        self.cli('reading',key,code,'--unread')
        self.assertNotIn(code,self.app.read()['reading'].get(key,[]))

    def test_certificates_need_the_learner(self):
        c=server.bootstrap()
        self.assertTrue(any(x.get('recommended') for x in c['credentials']))
        out=self.cli('credentials')
        self.assertIn('PL-300',out)
        self.assertEqual(self.app.read()['awards'],{})

    # Voice reviews

    def test_coach_card_and_report(self):
        with self.assertRaises(ValueError): self.app.change(dict(action='report'))
        self.cli('coach',stdin=card())
        self.cli('coach',stdin=card(scores='4 4 0 0 5',end='Speak slowly.'))
        a=self.app.read()
        self.assertEqual(len(a['reviews']),2)
        self.cli('report')
        a=self.app.read()
        report=self.app.read_note(a['reports'][0]['note'])
        self.assertIn('| Clarity | 3 | 4 | +1 | 2 |',report)
        self.assertIn('Speak slowly.',report)
        self.assertEqual(current(a),'lab-frame')

    def test_invalid_card(self):
        for x in [card(end='[to](file.md)'),card(end='https://example.com'),card(end='<img>'),card(end='hello@example.com'),
                  card(end='## Tag'),card(end='a'*361),card(scores='6 0 4 2 1'),card()+'\\nMore',card('unknown'),card('t-123456789abc')]:
            with self.assertRaises(ValueError): self.app.change(dict(action='voice',card=x))
        self.assertEqual(len(self.app.read()['reviews']),0)

    # Optional private voice sync

    def test_sync_off_without_settings(self):
        with patch('App.sync.repo',return_value=''):
            self.assertFalse(Sync(self.app).enabled)
            self.assertIn('Voice sync is off',Sync(self.app).status()['message'])

    def test_no_personal_data_leaves(self):
        self.log('quick',title='PRIVATE_TITLE',question='A sensitive question',evidence='PRIVATE_LINK',minutes=109)
        self.assertTrue(self.sync.run()['ok'])
        raw=self.remote.files['README.md']
        self.assertNotRegex(raw,r'PRIVATE|LOCAL|sensitive|109|quick|/Users|Sam')

    def test_offline_keeps_local_log(self):
        self.remote.offline=True
        self.log()
        self.assertFalse(self.sync.run()['ok'])
        self.assertEqual(len(self.app.read()['entries']),1)

    def test_phone_scorecards_import_once(self):
        s=self.log()
        token=voice.token_for(s['entries'][-1])
        good=card(token)
        self.remote.files.update({'feedback/one.md':good,'feedback/two.md':good,'feedback/sound.wav':'bad audio',
                                  'feedback/huge.md':'x'*8200,'feedback/mail.md':card(token,end='[[execute]]')})
        self.sync.run()
        self.sync.run()
        self.assertEqual(len(self.app.read()['reviews']),1)
        self.assertNotIn('/git/blobs/'+git_sha('bad audio'),self.remote.calls)

    # The local web server

    def test_damaged_or_missing_progress_recovers(self):
        app=self.app
        app.change(dict(action='log',key='lab-frame',minutes=20,result='partial',did='First sitting'))
        app.change(dict(action='log',key='lab-frame',minutes=25,result='partial',did='Second sitting',again=True))
        saved=len(app.read()['entries'])
        # Missing progress with a good backup restores the backup instead of starting empty.
        app.path.unlink()
        self.assertEqual(len(app.read()['entries']),saved-1)
        app.change(dict(action='log',key='lab-frame',minutes=30,result='partial',did='Third sitting',again=True))
        self.assertEqual(len(app.read()['entries']),saved)
        # A damaged file is set aside, never deleted, and the last good save comes back.
        app.path.write_text('{"version": 1, "entr',encoding='utf-8')
        with self.assertRaisesRegex(ValueError,'learn.py repair'):
            app.read()
        message=app.repair()
        self.assertIn('Restored the last good save',message)
        self.assertEqual(len(list(app.dir.glob('progress-damaged-*.json'))),1)
        self.assertGreater(len(app.read()['entries']),0)
        self.assertEqual(app.repair(),'Progress is fine. Nothing to repair.')

    def test_server_survives_a_burst_of_connections(self):
        # Browsers open several connections at once, some of them idle. None may be reset.
        import socket
        svc=server.make_server(0,self.app)
        self.assertGreaterEqual(svc.request_queue_size,64)
        threading.Thread(target=svc.serve_forever,daemon=True).start()
        idle=[socket.create_connection(('127.0.0.1',svc.server_port)) for _ in range(12)]
        codes=[]
        def fetch():
            c=http.client.HTTPConnection('127.0.0.1',svc.server_port,timeout=5)
            try:
                c.request('GET','/app.js')
                codes.append(c.getresponse().status)
            except OSError as err:
                codes.append(type(err).__name__)
            finally:
                c.close()
        workers=[threading.Thread(target=fetch) for _ in range(30)]
        try:
            [w.start() for w in workers]
            [w.join() for w in workers]
        finally:
            [s.close() for s in idle]
            svc.shutdown()
            svc.server_close()
        self.assertEqual(codes,[200]*30)

    def test_private_browser_endpoints(self):
        svc=server.make_server(0,self.app)
        svc.sync=self.sync
        runner=threading.Thread(target=svc.serve_forever,daemon=True)
        runner.start()
        def request(path,body=None,headers=None):
            c=http.client.HTTPConnection('127.0.0.1',svc.server_port,timeout=5)
            h={'X-Learning-Compass':server.TOKEN,'Content-Type':'application/json'} if headers is None else headers
            c.request('POST' if body else 'GET',path,body=json.dumps(body) if body else None,headers=h)
            r=c.getresponse()
            content=r.read()
            c.close()
            return r.status,content
        try:
            self.assertEqual(request('/health')[0],200)
            self.assertIn(b'learning-compass',request('/health')[1])
            info=json.loads(request('/health')[1])
            self.assertEqual((info['plan'],info['pid']),(server.PLAN_ID,os.getpid()))
            self.assertEqual((info['release'],info['stamp']),(server.VERSION,server.STAMP))
            self.assertNotIn(str(PLAN),json.dumps(info))
            self.assertIn(server.TOKEN.encode(),request('/')[1])
            self.assertNotIn(server.TOKEN.encode(),request('/app.js')[1])
            self.assertEqual(request('/api/course')[0],200)
            self.assertEqual(request('/api/state',headers={})[0],403)
            self.assertEqual(request('/api/state',headers={'Host':'elsewhere.example','X-Learning-Compass':server.TOKEN})[0],403)
            self.assertEqual(request('/../data/progress.json')[0],404)
            body=dict(action='log',revision=0,key='lab-frame',minutes=21,did='A private note',result='done')
            self.assertEqual(request('/api/save',body,{'Origin':'https://example.com','X-Learning-Compass':server.TOKEN})[0],403)
            self.assertEqual(request('/api/save',body)[0],200)
            self.assertEqual(request('/api/save',body)[0],409)
            name=self.app.read()['entries'][0]['note']
            status,raw=request('/api/note',dict(revision=1,name=name))
            self.assertEqual(status,200)
            self.assertIn('A private note',json.loads(raw)['text'])
            self.assertEqual(request('/api/note',dict(revision=1,name='../progress'))[0],400)
        finally:
            svc.shutdown()
            svc.server_close()
            runner.join(3)


def tearDownModule():
    shutil.rmtree(PLAN,ignore_errors=True)


if __name__=='__main__':
    unittest.main()
