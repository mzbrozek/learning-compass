"""Serve only the dashboard on the local loopback interface. The handoff worker makes the only outbound requests."""
from contextlib import contextmanager
import fcntl
import hashlib
import http.client
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import json
import os
from pathlib import Path
import secrets
import signal
import subprocess
import sys
import tempfile
import time
from urllib.parse import urlsplit
import webbrowser

from .course import COURSE, INDEX, prompt
from .store import Store, Stale, now
from .config import APP_ID, COURSE_FILE, DASHBOARD_PORT, JOBS_FILE, PLAN, ROOT, SETTINGS_FILE, VERSION, settings
from .sync import Sync
from . import voice

PORT=DASHBOARD_PORT
PUBLIC=Path(__file__).parent/'public'
ASSETS={'/':'index.html','/app.js':'app.js','/style.css':'style.css',
        '/journey.js':'journey.js','/lesson.js':'lesson.js','/skills.js':'skills.js','/experience.css':'experience.css',
        '/teaching.js':'teaching.js','/teaching.css':'teaching.css',
        '/roles.js':'roles.js','/roles.css':'roles.css',
        '/icons.svg':'icons.svg','/mark.svg':'mark.svg','/hills.svg':'hills.svg'}
MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
      '.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'}
TOKEN=secrets.token_urlsafe(32)
# Tells two plan folders apart without revealing the path.
PLAN_ID=hashlib.sha256(str(PLAN).encode()).hexdigest()[:16]

def stamp():
    """Changes whenever the app code, course or settings change, so open can restart an outdated dashboard."""
    files=[ROOT/'learn.py',*sorted((ROOT/'App').glob('*.py')),COURSE_FILE,SETTINGS_FILE]
    parts=[VERSION]+[f'{f.name}:{f.stat().st_mtime_ns}:{f.stat().st_size}' if f.exists() else f.name+':-' for f in files]
    return hashlib.sha256('|'.join(parts).encode()).hexdigest()[:16]

STAMP=stamp()

def jobs():
    """Optional saved role examples. A missing or broken file shows an empty page."""
    try:
        data=json.loads(JOBS_FILE.read_text(encoding='utf-8'))
        if isinstance(data,dict) and isinstance(data.get('jobs'),list):
            return {'date':str(data.get('date','')),'jobs':[j for j in data['jobs'] if isinstance(j,dict)],
                    'places':[str(x) for x in data.get('places',[])],'facts':[str(x) for x in data.get('facts',[])],
                    'questions':[str(x) for x in data.get('questions',[])]}
    except (OSError,ValueError):
        pass
    return {'date':'','jobs':[],'places':[],'facts':[],'questions':[]}

def bootstrap():
    options=settings()
    launch=options['assistant'].get('launch')
    return {**COURSE,'workspace':str(ROOT),'voiceSetup':voice.setup(),'jobs':jobs(),
        'assistant':{'name':options['assistant'].get('name') or 'your AI assistant',
                     'launch':launch if launch in ('codex','none') else 'none'},
        'learner':str(options.get('learner') or ''),
        'promptsById':{key:prompt(key) for key in INDEX}}

class Handler(BaseHTTPRequestHandler):
    # Drop a connection that sends nothing for a minute, so stuck clients can't pile up threads.
    timeout=60

    def log_message(self,*args):
        pass
    def send(self,status,body,typ='application/json; charset=utf-8'):
        if not isinstance(body,bytes):
            body=json.dumps(body,ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        for name,value in {
            'Content-Type':typ,'Content-Length':str(len(body)),'Cache-Control':'no-store',
            'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
            'X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin',
            'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}.items():
            self.send_header(name,value)
        self.end_headers()
        self.wfile.write(body)

    def authorised(self,secure=True):
        host=f'127.0.0.1:{self.server.server_port}'
        good=(self.headers.get('Host')==host and self.headers.get('Origin','http://'+host)=='http://'+host
             and (not secure or secrets.compare_digest(self.headers.get('X-Learning-Compass','').encode(),TOKEN.encode())))
        if not good:
            self.send(403,{'error':'Reopen the local dashboard to refresh your connection.'})
        else:
            self.server.last_access=time.monotonic()
        return good

    def snapshot(self,state=None):
        result=state or self.server.store.public()
        return dict(result,cloud=self.server.sync.status(result))
    def phone(self,token):
        return {'prompt':voice.setup() if token=='dot-setup' else voice.phone_prompt(self.server.store.read(),token)}

    def do_GET(self):
        url=urlsplit(self.path).path
        if not self.authorised(url in ('/api/course','/api/state')):
            return
        try:
            if url in ASSETS:
                file=PUBLIC/ASSETS[url]
                raw=file.read_bytes()
                if url=='/':
                    raw=raw.replace(b'__LOCAL_TOKEN__',TOKEN.encode())
                self.send(200,raw,MIME[file.suffix])
            elif url=='/api/course':
                self.send(200,self.server.course)
            elif url=='/api/state':
                self.send(200,self.snapshot())
            elif url=='/health':
                self.send(200,{'app':APP_ID,'version':1,'release':VERSION,'stamp':STAMP,'plan':PLAN_ID,'pid':os.getpid()})
            else:
                self.send(404,{'error':'Page not found.'})
        except (OSError, ValueError) as err:
            self.send(500,{'error':str(err)})

    def do_POST(self):
        if not self.authorised():
            return
        if self.path not in ('/api/save','/api/phone','/api/sync','/api/note') or self.headers.get_content_type()!='application/json':
            self.send(400,{'error':'Use the dashboard form.'})
            return
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<=131072:
                raise ValueError('Keep the entry under 128 KiB.')
            data=json.loads(self.rfile.read(n))
            if not isinstance(data,dict) or type(data.get('revision')) is not int:
                raise ValueError('Refresh the dashboard first.')
            if self.path=='/api/note':
                if self.server.store.kind!='folder':
                    raise ValueError('Open this note in Obsidian.')
                result={'name':data.get('name'),'text':self.server.store.read_note(data.get('name'))}
            elif self.path=='/api/phone':
                result=self.phone(data.get('token'))
            elif self.path=='/api/sync':
                self.server.sync.schedule()
                result=self.snapshot()
            else:
                state=self.server.store.change(data)
                if data.get('action') in ('log','undo','settings'):
                    self.server.sync.schedule()
                result=self.snapshot(state)
        except Stale as err:
            self.send(409,{'error':str(err)})
        except (ValueError,TypeError) as err:
            self.send(400,{'error':str(err)})
        except OSError:
            self.send(500,{'error':'Could not write to disk. Check the my-plan folder and your notes folder.'})
        else:
            self.send(200,result)

class DashboardServer(ThreadingHTTPServer):
    # Browsers open many connections at once. Python's default queue of 5 resets the rest,
    # which leaves the page half-loaded.
    request_queue_size=128

def make_server(port,store):
    svc=DashboardServer(('127.0.0.1',port),Handler)
    svc.store=store
    svc.sync=Sync(store)
    payload=bootstrap()
    svc.course=json.dumps(payload,ensure_ascii=False).encode()
    svc.last_access=time.monotonic()
    svc.timeout=10
    return svc

def serve(port,store):
    with make_server(port,store) as server:
        print(f'http://127.0.0.1:{server.server_port}/',flush=True)
        signal.signal(signal.SIGTERM,lambda *_: sys.exit(0))
        loop(server)

def loop(server):
    server.sync.schedule()
    last_check=time.monotonic()
    # Retry while the dashboard is in use. No login agents or scheduled jobs.
    while time.monotonic()-server.last_access<4*3600:
        server.handle_request()
        if time.monotonic()-last_check>=180 and time.monotonic()-server.last_access<300:
            last_check=time.monotonic()
            server.sync.schedule()

def health(port):
    """The running dashboard's details, or None when nothing answers on the port."""
    for _ in range(3):
        c=http.client.HTTPConnection('127.0.0.1',port,timeout=.7)
        try:
            c.request('GET','/health')
            r=c.getresponse()
            body=r.read(512)
            try:
                info=json.loads(body) if r.status==200 else {}
            except ValueError:
                # A dashboard that is shutting down can answer with nothing. Ask again.
                time.sleep(.15)
                continue
            if isinstance(info,dict) and info.get('app')==APP_ID:
                return info
            raise ValueError(f'Another program is using port {port}. Put LEARNING_COMPASS_PORT={port+1} (or another free number) in front of each learn.py command.')
        except (OSError, http.client.HTTPException):
            return None
        finally:
            c.close()
    return None

@contextmanager
def one_at_a_time():
    """Run open and stop for one plan one after another, so two at once can't restart over each other."""
    with open(Path(tempfile.gettempdir())/f'learning-compass-{PLAN_ID}.lock','a') as f:
        fcntl.flock(f,fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(f,fcntl.LOCK_UN)

def ready(port):
    return health(port) is not None

def stop(port):
    """Stop the dashboard on this port, but only if it serves this plan folder."""
    with one_at_a_time():
        return _stop(port)

def _stop(port):
    info=health(port)
    if info is None:
        return False
    if info.get('plan')!=PLAN_ID or type(info.get('pid')) is not int:
        raise ValueError(f'A dashboard for another plan folder is using port {port}. Close it first.')
    os.kill(info['pid'],signal.SIGTERM)
    for _ in range(150):
        time.sleep(.1)
        if not ready(port): return True
    raise ValueError('The dashboard did not stop. Try again in a moment.')

def launch(port,show,restart=False):
    with one_at_a_time():
        _launch(port,restart)
    url=f'http://127.0.0.1:{port}/'
    print(url)
    if show:
        webbrowser.open(url)

def _launch(port,restart):
    info=health(port)
    if info and info.get('plan')!=PLAN_ID:
        raise ValueError(f'A dashboard for another plan folder is using port {port}. Close it first.')
    # An update or a course change restarts the dashboard, so it never shows an old version.
    if restart or (info and info.get('stamp')!=stamp()): _stop(port)
    if not ready(port):
        p=subprocess.Popen([sys.executable,'-B',str(ROOT/'learn.py'),'serve','--port',str(port)],
                   stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                   cwd=ROOT,start_new_session=True)
        for _ in range(50):
            time.sleep(.1)
            if ready(port): break
            if p.poll() is not None: break
        if not ready(port):
            raise ValueError('Could not start. Run python3 -B learn.py serve to see the error.')
