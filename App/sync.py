"""Automatic private GitHub handoff. Only one generated file can be written.

No local checkout, staged files, path chosen by a browser, or credential store of our own.
The service asks the signed-in GitHub CLI to access the one repository by name and ID.
"""
import base64
from datetime import datetime
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import threading

from .config import settings, zone
from .store import now, write_atomic, INBOX_NOTE
from .voice import MARKER, brief, parse_card, repo


def repo_id():
    value=settings()['voice'].get('repoId')
    return value if type(value) is int and value>0 else 0
FEEDBACK=r'feedback/[a-zA-Z0-9][a-zA-Z0-9_.-]{0,100}\.md'
SHA=r'[a-f0-9]{40}'

class Retry(Exception):
    pass

def self_repo():
    return repo()

def git_sha(content):
    raw=content.encode('utf-8')
    return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()

def api(endpoint='',payload=None):
    cmd=next((f for f in ('/opt/homebrew/bin/gh','/usr/local/bin/gh') if os.access(f,os.X_OK)),None)
    if not cmd:
        raise Retry('Install GitHub CLI or check its path. Your progress is safe on this computer.')
    if not repo():
        raise Retry('Voice sync is off. Your progress is safe on this computer.')
    args=[cmd,'api','--hostname','github.com','repos/'+repo()+endpoint]
    if payload is not None:
        if endpoint!='/contents/README.md':
            raise Retry('Unexpected file. Remote write blocked.')
        args+=['--method','PUT','--input','-']
    env={k:v for k,v in os.environ.items() if k in ('HOME','PATH','LANG','TMPDIR','USER','LOGNAME','GH_CONFIG_DIR')}
    env.update(GH_PROMPT_DISABLED='1',GH_NO_UPDATE_NOTIFIER='1',GH_PAGER='cat',NO_COLOR='1')
    try:
        p=subprocess.run(args,input=json.dumps(payload).encode() if payload else b'',timeout=12,
            stdout=subprocess.PIPE,stderr=subprocess.PIPE,env=env,cwd=Path.home())
        if p.returncode:
            msg=p.stderr.lower()
            if b'401' in msg or b'auth login' in msg or b'403' in msg or b'404' in msg:
                raise Retry('Check GitHub CLI access to the private voice repo. Sync will retry.')
            raise Retry('GitHub is unavailable. Changes are local and will retry automatically.')
        return json.loads(p.stdout)
    except (subprocess.TimeoutExpired,OSError,ValueError) as exc:
        raise Retry('Could not reach GitHub. Your lesson is saved locally. Sync will retry.') from exc

def decode(blob,limit):
    if not isinstance(blob,dict) or blob.get('encoding')!='base64' or blob.get('size',limit+1)>limit:
        raise ValueError('Unexpected GitHub file.')
    raw=base64.b64decode(blob['content'].replace('\n',''),validate=True)
    if len(raw)>limit:
        raise ValueError('Oversized file.')
    return raw.decode('utf-8')

class Sync:
    def __init__(self,store,transport=None):
        self.store=store
        self.request=transport or api
        # Off unless the learner named their own private repository and its ID in settings.json.
        self.enabled=bool(transport or (repo() and repo_id()))
        self.status_path=store.dir/'handoff.json'
        self._queue=threading.Lock()
        self._active=False
        self._again=False

    def _read(self):
        try:
            obj=json.loads(self.status_path.read_text(encoding='utf-8'))
            if not isinstance(obj,dict):
                return {}
            return obj
        except (OSError,ValueError):
            return {}

    def status(self,state=None):
        s=state if state is not None else self.store.read()
        result=self._read()
        pending=result.get('sent')!=git_sha(brief(s))
        info=dict(ok=result.get('ok',False),last=result.get('last'),synced=result.get('synced'),
                  message=result.get('message','Waiting to check GitHub.'),pending=pending,
                  busy=self._active,enabled=self.enabled,repo=repo(),invalid=result.get('invalid',0))
        if not self.enabled:
            info.update(message='Voice sync is off. To save a scorecard, paste its five lines into Voice reviews → Paste coaching on the dashboard, or give them to your assistant.',pending=False)
        elif not s.get('share',True):
            info.update(message='GitHub sync paused. Existing briefs stay in the private repo.',pending=False,ok=False)
        elif pending and result.get('ok'):
            info.update(message='Latest brief queued for GitHub.',ok=False)
        return info

    def _import(self,raw,source,day=None):
        _,_,_,digest=parse_card(raw)
        if any(r['digest']==digest for r in self.store.read()['reviews']):
            return False
        self.store.change({'action':'voice','card':raw,'written':day},source=source)
        return True

    def _inbox(self):
        # The learner owns this file. Never clear or change text they have pasted.
        inbox=self.store.project/(INBOX_NOTE+'.md')
        if not self.store.vault_ok() or not inbox.is_file() or inbox.is_symlink():
            return 0,0
        if inbox.stat().st_size>512000:
            return 0,1
        lines=[x.strip() for x in inbox.read_text(encoding='utf-8').splitlines() if x.strip()]
        added,bad=0,0
        for i,line in enumerate(lines):
            if not line.startswith('VOICE1 '):
                continue
            try:
                added+=int(self._import('\n'.join(lines[i:i+5]),'inbox'))
            except ValueError:
                bad+=1
        return added,bad

    def _check(self):
        repo=self.request()
        if (repo.get('id')!=repo_id() or repo.get('full_name')!=self_repo() or repo.get('private') is not True
            or repo.get('visibility')!='private' or repo.get('default_branch')!='main' or repo.get('archived')):
            raise Retry('Sync stopped. The private repository or its visibility changed.')

    def _github(self,status):
        self._check()
        tree=self.request('/git/trees/main?recursive=1')
        if tree.get('truncated') or not isinstance(tree.get('tree'),list):
            raise Retry('Cannot safely read the private repository. Check its contents.')
        paths={i['path']:i for i in tree['tree'] if i.get('type')=='blob' and i.get('mode')=='100644'
            and re.fullmatch(SHA,i.get('sha',''))}
        current=paths.get('README.md')
        if not current:
            raise Retry('The expected voice brief is missing. Check the repository before syncing.')
        state=self.store.read()
        desired=brief(state)
        sha=git_sha(desired)
        if current['sha']!=sha:
            if current.get('size',9999)>4096:
                raise Retry('Voice brief changed outside the app. Check README.md before syncing.')
            prior=decode(self.request('/git/blobs/'+current['sha']),4096)
            if not prior.startswith(MARKER+'\n') or git_sha(prior)!=current['sha']:
                raise Retry('Voice brief changed outside the app. Check README.md before syncing.')
            state=self.store.read()
            if not state.get('share',True):
                raise Retry('GitHub sync paused.')
            desired=brief(state)
            if len(desired.encode())>3000:
                raise Retry('Voice brief exceeds the private sharing limit.')
            sha=git_sha(desired)
            reply=self.request('/contents/README.md',{
                'message':'Refresh the latest voice exercise','branch':'main','sha':current['sha'],
                'content':base64.b64encode(desired.encode('utf-8')).decode('ascii')})
            if reply.get('content',{}).get('sha')!=sha:
                raise Retry('GitHub did not confirm the new brief. Sync will retry.')
        status['sent']=sha
        status['synced']=now().isoformat(timespec='seconds')
        seen=set(status.get('seen',[]))
        bad=0
        added=0
        for path,item in sorted(paths.items()):
            if not re.fullmatch(FEEDBACK,path) or item['sha'] in seen:
                continue
            if added>=20:
                raise Retry('More coaching will import on the next sync.')
            try:
                if not 0<item.get('size',0)<=8192:
                    raise ValueError('Bad card size.')
                data=decode(self.request('/git/blobs/'+item['sha']),8192)
                if git_sha(data)!=item['sha']:
                    raise ValueError('Card could not be verified.')
                parse_card(data)
                commits=self.request('/commits?path='+path+'&per_page=1')
                stamp=commits[0]['commit']['committer']['date']
                day=datetime.fromisoformat(stamp.replace('Z','+00:00')).astimezone(zone()).isoformat()
                added+=int(self._import(data,'github',day))
            except (ValueError,KeyError,IndexError,UnicodeError):
                bad+=1
                continue
            seen.add(item['sha'])
            status['seen']=sorted(seen)
        return added,bad

    def run(self):
        # Independent of the progress lock. A slow network cannot block a local log.
        if self.store.dir.is_symlink():
            raise ValueError('Check the local data directory.')
        self.store.dir.mkdir(mode=0o700,exist_ok=True)
        with (self.store.dir/'.sync.lock').open('a') as f:
            try:
                fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)
            except BlockingIOError:
                return dict(self.status(),busy=True)
            status=self._read()
            added=bad=0
            status.update(last=now().isoformat(timespec='seconds'),ok=False)
            try:
                added,bad=self._inbox()
                if self.enabled and self.store.read().get('share',True):
                    extra,blocked=self._github(status)
                    added+=extra
                    bad+=blocked
                    status.update(ok=True,message='Latest brief synced with private GitHub.')
                else:
                    status['message']='Local notes checked.'
            except Retry as err:
                status['message']=str(err)
            except (OSError,ValueError,KeyError,TypeError,AttributeError,IndexError):
                status['message']='Sync paused. Check the voice repo and your voice inbox note. Local lessons are safe.'
            if added:
                status['message']+=f' Imported {added} voice '+('review.' if added==1 else 'reviews.')
            if bad:
                status['message']+=f' Check {bad} unreadable or unmatched scorecard(s).'
            status.update(invalid=bad)
            write_atomic(self.status_path,json.dumps(status,indent=2)+'\n')
        return self.status()

    def schedule(self):
        """Coalesce consecutive saves, but run once more if the lesson changed mid-upload."""
        with self._queue:
            if self._active:
                self._again=True
                return
            self._active=True
        def worker():
            try:
                while True:
                    self.run()
                    with self._queue:
                        if not self._again:
                            self._active=False
                            return
                        self._again=False
            except Exception:
                with self._queue:
                    self._active=False
        threading.Thread(target=worker,name='voice-handoff',daemon=True).start()
