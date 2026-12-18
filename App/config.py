"""Where the learner's files live and their optional settings. Standard library only.

Everything personal lives in one private folder, my-plan/ by default. Set the
LEARNING_COMPASS_PLAN environment variable to use another folder (the sample
course uses this).
"""
from datetime import datetime
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLAN = Path(os.environ.get('LEARNING_COMPASS_PLAN') or ROOT / 'my-plan').expanduser().resolve()
DATA = PLAN / 'data'
COURSE_FILE = PLAN / 'course.json'
SETTINGS_FILE = PLAN / 'settings.json'
JOBS_FILE = PLAN / 'jobs.json'
PRACTICE = PLAN / 'practice'
DASHBOARD_PORT = int(os.environ.get('LEARNING_COMPASS_PORT') or 48780)
APP_ID = 'learning-compass'

DEFAULTS = {
    'learner': '',
    'timezone': '',
    'weekStartsMonday': True,
    'assistant': {'name': 'your AI assistant', 'launch': 'none'},
    'notes': {'kind': 'folder', 'vault': '', 'inbox': '00 Inbox', 'hub': 'Learning Compass', 'project': '01 Projects/Learning Compass'},
    'voice': {'repo': '', 'repoId': 0},
    'phone': {'enabled': False},
}


def _merge(base, extra):
    out = dict(base)
    for key, value in (extra or {}).items():
        if isinstance(value, dict) and isinstance(base.get(key), dict):
            out[key] = _merge(base[key], value)
        else:
            out[key] = value
    return out


def settings():
    """Read settings.json, falling back to safe defaults for anything missing."""
    try:
        raw = json.loads(SETTINGS_FILE.read_text(encoding='utf-8'))
        if not isinstance(raw, dict):
            raise ValueError
    except FileNotFoundError:
        raw = {}
    except (OSError, ValueError) as err:
        raise ValueError('my-plan/settings.json could not be read. Ask your assistant to fix it.') from err
    return _merge(DEFAULTS, raw)


def zone():
    """The learner's time zone, or the computer's own."""
    name = settings().get('timezone')
    if name:
        try:
            from zoneinfo import ZoneInfo
            return ZoneInfo(name)
        except Exception:
            pass
    return datetime.now().astimezone().tzinfo
