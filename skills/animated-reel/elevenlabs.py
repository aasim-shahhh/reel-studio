"""ElevenLabs key: find it, link it, test it. The key is never printed and never put in a process list."""
import getpass, json, os, re, subprocess, sys, webbrowser
from pathlib import Path

PAGE = 'https://elevenlabs.io/app/developers/api-keys'
NAMES = ('ELEVENLABS_API_KEY', 'ELEVEN_LAB')
SERVICE = 'reel-studio-elevenlabs'
FILE = Path.home() / '.config/reel-studio/elevenlabs.key'
MAC = sys.platform == 'darwin'
SCOPES = 'Text to Speech, Speech to Text, User (read) and Voices (read)'
HELP = """reel.py link              ask for the key in a private window (Mac) or a hidden prompt, test it, save it
reel.py link --env        the same, but save it in .env of this project only
reel.py link --stdin      read the key from standard input, for scripts
reel.py link --status     show which key is used and test it
reel.py link --remove     delete the saved key"""


def security(*words):
    """Commands go through standard input, so the key does not show in the process list."""
    return subprocess.run(['security', '-i'], input=' '.join(words) + '\n', capture_output=True, text=True)


def saved():
    if MAC:
        r = subprocess.run(['security', 'find-generic-password', '-s', SERVICE, '-w'], capture_output=True, text=True)
        return r.stdout.strip() if r.returncode == 0 else ''
    return FILE.read_text().strip() if FILE.exists() else ''


def find(root=None):
    """First match wins: .env of the project, saved key, environment. A key linked on purpose beats one that is set for other tools."""
    env = Path(root) / '.env' if root else None
    if env and env.exists():
        for n in NAMES:
            m = re.search(rf"^(?:export\s+)?{n}[ \t]*=[ \t]*[\"']?([^\"'\s#]+)", env.read_text(), re.M)
            if m:
                return m[1], f'{env} ({n})'
    k = saved()
    if k:
        return k, 'Mac Keychain' if MAC else str(FILE)
    for n in NAMES:
        if os.environ.get(n, '').strip():
            return os.environ[n].strip(), f'environment variable {n}'
    return '', ''


def request(path, args, key, seconds=80):
    if not re.fullmatch(r'[\w-]+', key):
        return {'error': 'the key has characters that no ElevenLabs key has'}
    o = subprocess.run(['curl', '-sS', '-m', str(seconds), '-K', '-', 'https://api.elevenlabs.io/v1/' + path] + args,
                       input=f'header = "xi-api-key: {key}"\n'.encode(), capture_output=True)
    try:
        return json.loads(o.stdout)
    except ValueError:
        return {'error': (o.stdout[:200] or o.stderr[:200]).decode(errors='replace') or 'empty reply'}


def reason(d):
    """The short reason in an error reply, or an empty string for a good reply."""
    if 'error' in d:
        return str(d['error'])
    e = d.get('detail')
    return '' if not e else (str(e.get('message') or e.get('status')) if isinstance(e, dict) else str(e)[:200])


def test(key, voices):
    """Free requests only. Returns False when the key cannot be used."""
    d = request('user/subscription', [], key, 20)
    if 'character_limit' in d:
        print(f"key works: plan {d.get('tier')}, {d['character_limit'] - d['character_count']:,} of {d['character_limit']:,} voice characters left")
        if d.get('tier') == 'free':
            print('note: the free plan cannot use Voice Library voices through the API, so these voices may be refused')
    elif 'user_read' in reason(d):
        print('the key is missing the User (read) permission')
        return False
    else:
        print('ElevenLabs refused the key:', reason(d))
        return False
    for who, v in voices.items():
        r = request('voices/' + v, [], key, 20)
        print(f'{who} voice:', r['name'] if 'name' in r else 'not confirmed, ' + reason(r))
    return True


def ask():
    if MAC and not sys.stdin.isatty():
        s = ('display dialog "Paste your ElevenLabs API key.\n\nIt is saved on this Mac only. Claude does not see it." default answer "" with hidden answer '
             'with title "Link ElevenLabs" buttons {"Cancel", "Link"} default button "Link" cancel button "Cancel" giving up after 540')
        r = subprocess.run(['osascript', '-e', 'tell current application to activate', '-e', s, '-e', 'text returned of result'], capture_output=True, text=True)
        return r.stdout.strip()
    if sys.stdin.isatty():
        return getpass.getpass('Paste your ElevenLabs API key (hidden): ').strip()
    print('STOP: no way to ask for the key here. Run this command in your own terminal.')
    sys.exit(1)


def save(key):
    if MAC:
        security('add-generic-password', '-U', '-s', SERVICE, '-a', 'default', '-w', key)
        if saved() != key:
            print('STOP: the Keychain did not save the key')
            sys.exit(1)
        return 'Mac Keychain'
    FILE.parent.mkdir(parents=True, exist_ok=True)
    FILE.touch(mode=0o600)
    FILE.chmod(0o600)
    FILE.write_text(key + '\n')
    return str(FILE)


def save_env(root, key):
    f = Path(root) / '.env'
    f.touch(mode=0o600)
    f.chmod(0o600)
    s = f.read_text()
    line, rx = f'{NAMES[0]}={key}', rf"^(?:export\s+)?(?:{'|'.join(NAMES)})[ \t]*=.*$"
    s = re.sub(rx, line, s, count=1, flags=re.M) if re.search(rx, s, re.M) else s + ('\n' if s and not s.endswith('\n') else '') + line + '\n'
    f.write_text(s)
    return str(f) + ' (never commit this file)'


def link(root, voices, *flags):
    if set(flags) - {'--env', '--stdin', '--status', '--remove'} or len(flags) > 2:
        print(HELP)
        sys.exit(1)
    if '--remove' in flags:
        if MAC:
            subprocess.run(['security', 'delete-generic-password', '-s', SERVICE], capture_output=True)
        FILE.unlink(missing_ok=True)
        k, where = find(root)
        print('saved key deleted' + (f'; still in use: the key from {where}' if k else ''))
        return
    if '--status' in flags:
        k, where = find(root)
        if not k:
            print('ElevenLabs is not linked. Run: reel.py link')
            sys.exit(1)
        print('key from', where)
        sys.exit(0 if test(k, voices) else 1)
    if '--env' in flags and not root:
        print('STOP: no project here. Run `reel.py init` first, or link without --env.')
        sys.exit(1)
    if '--stdin' in flags:
        key = sys.stdin.readline().strip()
    else:
        print(f'Make a key on {PAGE}\nIt needs: {SCOPES}. A window asks for it now.', flush=True)
        webbrowser.open(PAGE)
        key = ask()
    if not key:
        print('STOP: no key entered, nothing changed')
        sys.exit(1)
    if not test(key, voices):
        print('STOP: nothing saved')
        sys.exit(1)
    print('linked, saved in', save_env(root, key) if '--env' in flags else save(key))
    now, where = find(root)
    if now != key:
        print(f'note: the key from {where} comes first and is a different one. Remove it to use the new key.')
