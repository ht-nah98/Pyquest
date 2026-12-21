// Python side of the runner: writes the child's files, runs them with limits, and returns JSON.
export const HOST_SOURCE = String.raw`
import ast, json, math, os, shutil, sys, types
import pyquest

PROJECT = "/home/pyodide/project"
_game = {"globals": None, "files": set()}


class _LineLimit(Exception):
    pass


def _write_files(files):
    os.chdir("/")
    shutil.rmtree(PROJECT, ignore_errors=True)
    os.makedirs(PROJECT, exist_ok=True)
    for path, text in files.items():
        full = os.path.join(PROJECT, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8") as f:
            f.write(text)
    os.chdir(PROJECT)
    if PROJECT not in sys.path:
        sys.path.insert(0, PROJECT)
    # Forget modules imported from an earlier run's files.
    for name, mod in list(sys.modules.items()):
        origin = getattr(mod, "__file__", None) or ""
        if origin.startswith(PROJECT):
            del sys.modules[name]
    return {os.path.join(PROJECT, p) for p in files}


def _plain(value):
    """A number, word or True/False the page can read. JSON has no inf or nan and no endless whole numbers:
    those become a word. None for anything else."""
    if isinstance(value, float) and not abs(value) < float("inf"):
        return str(float(value))
    if isinstance(value, int) and value.bit_length() > 100:
        return "số rất dài"
    return value if isinstance(value, (bool, int, float, str)) else None


def _vars(g):
    out = {}
    for k, v in g.items():
        v = _plain(v)
        # Only the library's own constants: a child may call a variable "clicked" without losing it.
        if v is None or not isinstance(k, str) or k.startswith("_") or k in ("WIDTH", "HEIGHT"):
            continue
        out[k] = v
    return out


def _error(exc, user_files):
    line, names = None, {}
    if isinstance(exc, SyntaxError) and exc.filename in user_files:
        line = exc.lineno
    else:
        tb = exc.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename in user_files:
                line, names = tb.tb_lineno, tb.tb_frame.f_globals
            tb = tb.tb_next
    kind = type(exc).__name__
    try:
        msg = exc.msg if isinstance(exc, SyntaxError) else str(exc)
    except Exception:  # the child's own __str__ fails
        msg = kind
    if isinstance(exc, UnboundLocalError):
        # "global" only helps when the file has that variable; else it is simply not there yet.
        found = [n for n in msg.split("'")[1:2] if n not in names]
        if found:
            kind, msg = "NameError", "name '" + found[0] + "' is not defined"
    # A pyquest command used without "from pyquest import *": say what to add.
    elif isinstance(exc, NameError) and getattr(exc, "name", None) in pyquest.__all__:
        kind = "MissingImport"
    return {"type": kind, "msg": msg, "line": line}


MAX_CALLS = 300


def _arg(value):
    """An argument as the 📞 calls panel shows it: numbers, words and True/False as they are."""
    if isinstance(value, str) and len(value) > 30:
        return value[:29] + "…"
    plain = _plain(value)
    if plain is not None:
        return plain
    try:
        text = repr(value)
    except Exception:  # a list with an endless number inside, the child's own __repr__
        text = type(value).__name__
    return text if len(text) <= 30 else text[:29] + "…"


def _tracer(user_files, max_lines):
    count = [0]
    state = pyquest._state
    pushed = set()

    def local(frame, event, arg):
        if event == "line":
            count[0] += 1
            if count[0] > max_lines:
                raise _LineLimit()
        elif event == "return" and id(frame) in pushed:
            pushed.discard(id(frame))
            state["stack"].pop()
        return local

    def global_(frame, event, arg):
        code = frame.f_code
        if code.co_filename not in user_files:
            return None
        # Only real function calls: not module or class bodies (no CO_OPTIMIZED), not generator resumes.
        if (event == "call" and not code.co_name.startswith("<") and code.co_flags & 0x1
                and not code.co_flags & 0x20):
            # One of the child's own functions starts: remember it, so its drawings know who made them.
            calls = state["calls"]
            cid = None
            if len(calls) < MAX_CALLS:
                cid = len(calls)
                caller = frame.f_back
                line = caller.f_lineno if caller is not None and caller.f_code.co_filename in user_files else None
                names = code.co_varnames[:code.co_argcount]
                calls.append({"id": cid, "parent": state["stack"][-1] if state["stack"] else None,
                              "name": code.co_name, "args": {n: _arg(frame.f_locals.get(n)) for n in names},
                              "line": line})
            else:
                state["calls_truncated"] = True
            state["stack"].append(cid)
            pushed.add(id(frame))
        return local

    return global_


def _exec(fn, user_files, max_lines, tracer=None):
    """Runs fn() under the line limit (or under tracer, which keeps its own). Returns (error, stopped_by_limit)."""
    sys.settrace(tracer if tracer is not None else _tracer(user_files, max_lines))
    out, sys.stdout = sys.stdout, _Bubbles()
    try:
        fn()
        return None, False
    except (pyquest._EventLimit, _LineLimit):
        return None, True
    except BaseException as exc:  # the child's own error, reported in Vietnamese
        return _error(exc, user_files), False
    finally:
        sys.settrace(None)
        try:
            sys.stdout.flush()
        except (pyquest._EventLimit, _LineLimit):
            pass
        sys.stdout = out


def _module_globals(main):
    # Like real Python: nothing is imported for the child. Lesson code starts with "from pyquest import *".
    return {"__name__": "__main__", "__file__": os.path.join(PROJECT, main), "__builtins__": __builtins__}


class _Bubbles:
    """sys.stdout during a run: a plain print() (no import) still becomes a speech bubble."""

    def __init__(self):
        self.buf = ""

    def write(self, text):
        self.buf += text
        while "\n" in self.buf:
            line, self.buf = self.buf.split("\n", 1)
            pyquest._emit({"t": "say", "text": line})
        return len(text)

    def flush(self):
        if self.buf:
            pyquest._emit({"t": "say", "text": self.buf})
            self.buf = ""


def _run_module(files, main, seed, max_events, max_lines, width, height):
    pyquest._reset(seed, max_events, width, height)
    user_files = _write_files(files)
    path = os.path.join(PROJECT, main)
    g = _module_globals(main)

    def go():
        with open(path, encoding="utf-8") as f:
            code = compile(f.read(), path, "exec")
        exec(code, g)

    err, stopped = _exec(go, user_files, max_lines)
    return g, user_files, err, stopped


def _result(g, err, stopped):
    st = pyquest._state
    out = {"events": st["events"], "vars": _vars(g) if g else {}, "stoppedByLimit": stopped,
           "calls": st["calls"]}
    if st["calls_truncated"]:
        out["callsTruncated"] = True
    if err is not None:
        out["error"] = err
    return json.dumps(out)


def run_script(files_json, main, seed, max_events, max_lines, width, height):
    g, _, err, stopped = _run_module(json.loads(files_json), main, seed, max_events, max_lines, width, height)
    return _result(g, err, stopped)


def start_game(files_json, main, seed, max_lines, width, height):
    g, user_files, err, stopped = _run_module(json.loads(files_json), main, seed, 100000, max_lines, width, height)
    if err is None and not stopped and not callable(g.get("update")):
        err = {"type": "PyQuestError", "msg": "missing update", "line": None}
    _game["globals"] = None if err else g
    _game["files"] = user_files
    _game["max_lines"] = max_lines
    return _result(g, err, stopped)


def set_assets(ids_json):
    pyquest._state["assets"] = set(json.loads(ids_json))


def step(keys_json, tapped, mouse_x=0, mouse_y=0, clicked=False):
    g = _game["globals"]
    if g is None:
        return json.dumps({"events": [], "vars": {}, "stoppedByLimit": False, "calls": [],
                           "error": {"type": "PyQuestError", "msg": "Game chưa chạy", "line": None}})
    pyquest._state["events"] = []
    pyquest._state["calls"] = []
    pyquest._state["calls_truncated"] = False
    pyquest._state["stack"] = []
    pyquest._state["keys"] = set(json.loads(keys_json))
    pyquest._state["tapped"] = bool(tapped)
    pyquest._state["mouse"] = (mouse_x, mouse_y)
    pyquest._state["clicked"] = bool(clicked)

    def frame():
        g["update"]()
        if callable(g.get("draw")):
            g["draw"]()
        pyquest._emit({"t": "frame"})

    err, stopped = _exec(frame, _game["files"], _game["max_lines"])
    if err is not None:
        _game["globals"] = None
    return _result(g, err, stopped)


# --- Tư Duy Code (ADR 0019): call the child's function with each test, and replay one call step by step. ---

MAX_ITEMS = 50


def _val(v, depth=0):
    """A value as JSON for the page: numbers, words, True/False, None and lists as they are; else {"repr": …}."""
    if v is None or isinstance(v, bool):
        return v
    if isinstance(v, str):
        return v if len(v) <= 200 else v[:199] + "…"
    if isinstance(v, int):
        # Past 2**52 a JavaScript number is no longer exact.
        return v if v.bit_length() <= 52 else {"repr": "số rất dài"}
    if isinstance(v, float):
        return v if math.isfinite(v) else {"repr": repr(v)}
    if isinstance(v, (list, tuple)) and depth < 3:
        items = [_val(x, depth + 1) for x in v[:MAX_ITEMS]]
        if len(v) > MAX_ITEMS:
            items.append({"repr": "…"})
        return items
    try:
        text = repr(v)
    except Exception:  # the child's own __repr__ fails
        text = type(v).__name__
    return {"repr": text if len(text) <= 60 else text[:59] + "…"}


def _same(got, exp):
    """got (from the child's function) equals exp (from the test's JSON). True/False is not 1/0."""
    try:
        return _same_or_raise(got, exp)
    except Exception:  # 10 ** 400 against a float, a child's own __eq__ that fails
        return False


def _same_or_raise(got, exp):
    if isinstance(exp, bool) or isinstance(got, bool):
        return type(got) is bool and type(exp) is bool and got == exp
    if isinstance(exp, (int, float)) and isinstance(got, (int, float)):
        if isinstance(exp, float) or isinstance(got, float):
            return math.isclose(got, exp, rel_tol=1e-9, abs_tol=1e-9)
        return got == exp
    if isinstance(exp, list):
        return (isinstance(got, (list, tuple)) and len(got) == len(exp)
                and all(_same_or_raise(a, b) for a, b in zip(got, exp)))
    return type(got) is type(exp) and got == exp


def _forbidden(files, names):
    """The forbidden names the child's code uses anywhere (a call or not: map(str, …) counts too)."""
    if not names:
        return []
    found = set()
    for text in files.values():
        try:
            tree = ast.parse(text)
        except SyntaxError:
            return []
        for node in ast.walk(tree):
            if isinstance(node, ast.Name) and node.id in names:
                found.add(node.id)
    return sorted(found)


MAX_POINTERS = 2


def _pointer_plan(path, first_line, cache):
    """What in one function of the child points at a cell (Cấp 2 · dãy ô): xs[i] with a plain name i, and
    for x in xs over a plain name. Read once per function from the file; nothing when it cannot be read."""
    key = (path, first_line)
    if key in cache:
        return cache[key]
    plan = {"subs": [], "loops": []}
    try:
        with open(path) as f:
            tree = ast.parse(f.read())
    except Exception:
        tree = None
    fn = None
    if tree is not None:
        for node in ast.walk(tree):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                start = min([node.lineno] + [d.lineno for d in node.decorator_list])
                if start == first_line:
                    fn = node
                    break
    if fn is not None:
        for node in ast.walk(fn):
            if (isinstance(node, ast.Subscript) and isinstance(node.value, ast.Name)
                    and isinstance(node.slice, ast.Name)):
                pair = (node.value.id, node.slice.id)
                if pair not in plan["subs"]:
                    plan["subs"].append(pair)
            elif (isinstance(node, ast.For) and isinstance(node.target, ast.Name)
                    and isinstance(node.iter, ast.Name)):
                plan["loops"].append((node.lineno, node.end_lineno, node.iter.id, node.target.id))
    cache[key] = plan
    return plan


def _pointers(frame, plan, rounds):
    """{list name: [{name, index}]} for this moment, or None. rounds: (loop line) -> the round the for is on."""
    loc = frame.f_locals
    line = frame.f_lineno
    at = {}

    def add(seq, name, index):
        value = loc.get(seq)
        if not isinstance(value, (list, tuple, str)) or isinstance(index, bool) or not isinstance(index, int):
            return
        if not 0 <= index < len(value):
            return
        marks = at.setdefault(seq, [])
        if len(marks) < MAX_POINTERS and all(m["name"] != name for m in marks):
            marks.append({"name": name, "index": index})

    for seq, name in plan["subs"]:
        if name in loc:
            add(seq, name, loc[name])
    for start, end, seq, name in plan["loops"]:
        if start <= line <= end and start in rounds:
            # On the for line itself the name still holds the round before: the mark stays under its value.
            add(seq, name, rounds[start] - 1 if line == start else rounds[start])
    return at or None


def _recorder(user_files, max_lines, steps, max_steps, cut):
    """A tracer that keeps every line and return inside the child's functions, with their variables.
    Only the call the page asked about gives "ret": a helper's or a recursive call's return does not, and neither
    does a function left by an error (Python reports that as a return of None)."""
    count = [0]
    outer = [None]
    raising = set()
    dead = [False]  # the line limit stopped the call: nothing after that is the child's code running
    plans = {}
    rounds = {}  # id(frame) -> {loop line: round}
    last = {}  # id(frame) -> the line before this one

    def rec(frame, ret=None, returned=False):
        if len(steps) >= max_steps:
            cut[0] = True
            return
        names = {k: _val(v) for k, v in frame.f_locals.items() if isinstance(k, str) and not k.startswith("_")}
        step = {"line": frame.f_lineno, "fn": frame.f_code.co_name, "vars": names}
        if returned:
            step["ret"] = _val(ret)
        else:
            code = frame.f_code
            at = _pointers(frame, _pointer_plan(code.co_filename, code.co_firstlineno, plans),
                           rounds.get(id(frame), {}))
            if at is not None:
                step["at"] = at
        steps.append(step)

    def count_round(frame):
        """A for line again straight from its own body is the next round; from anywhere else, round 0."""
        code = frame.f_code
        plan = _pointer_plan(code.co_filename, code.co_firstlineno, plans)
        line = frame.f_lineno
        before = last.get(id(frame))
        mine = rounds.setdefault(id(frame), {})
        for start, end, _seq, _name in plan["loops"]:
            if line == start:
                mine[start] = mine.get(start, -1) + 1 if before is not None and start < before <= end else 0
        last[id(frame)] = line

    def local(frame, event, arg):
        if event == "line":
            raising.discard(id(frame))  # an error caught by try/except: the function goes on
            count[0] += 1
            if count[0] > max_lines:
                dead[0] = True
                raise _LineLimit()
            count_round(frame)
            rec(frame)
        elif event == "exception":
            raising.add(id(frame))
        elif event == "return":
            failed = id(frame) in raising
            raising.discard(id(frame))
            if not failed and not dead[0] and id(frame) == outer[0]:
                rec(frame, arg, True)
        return local

    def global_(frame, event, arg):
        code = frame.f_code
        # Only the child's own functions (CO_OPTIMIZED): not the module body, not the library.
        if code.co_filename not in user_files or not code.co_flags & 0x1:
            return None
        if outer[0] is None:
            outer[0] = id(frame)
        return local

    return global_


def _call(func, args_json, user_files, max_lines, tracer=None):
    box = {}

    def go():
        box["value"] = func(*json.loads(args_json))

    err, stopped = _exec(go, user_files, max_lines, tracer)
    return box.get("value"), err, stopped


def _outcome(value, err, stopped):
    out = {"stopped": stopped}
    if err is not None:
        out["error"] = err
    elif not stopped:
        out["got"] = _val(value)
    return out


def run_problem(files_json, main, fn, cases_json, expects_json, trace_json, max_lines, max_steps, forbid_json):
    """cases: a list of args lists. expects: one value per case, or null (just run them).
    trace: args to replay step by step, or null. Returns JSON (see ProblemRun in types.ts)."""
    files = json.loads(files_json)
    out = {"forbidden": _forbidden(files, set(json.loads(forbid_json))), "cases": []}

    def fresh():
        """The file run again: every call starts from the same globals (a child's "global total" must not carry
        one test's total into the next). Returns (function, user_files) or None after filling out."""
        g, user_files, err, stopped = _run_module(files, main, 1, 1000, max_lines, 400, 600)
        if err is not None or stopped:
            out["error"] = err if err is not None else {"type": "LineLimit", "msg": "", "line": None}
            return None
        func = g.get(fn)
        if not callable(func):
            out["missing"] = True
            return None
        return func, user_files

    first = fresh()
    if first is None:
        return json.dumps(out)
    expects = json.loads(expects_json)
    for i, args in enumerate(json.loads(cases_json)):
        made = first if i == 0 else fresh()
        if made is None:
            return json.dumps(out)
        func, user_files = made
        value, err, stopped = _call(func, json.dumps(args), user_files, max_lines)
        case = _outcome(value, err, stopped)
        if expects is not None:
            case["ok"] = err is None and not stopped and _same(value, expects[i])
        out["cases"].append(case)
    trace_args = json.loads(trace_json)
    if trace_args is not None:
        made = fresh() if out["cases"] else first
        if made is None:
            return json.dumps(out)
        func, user_files = made
        steps, cut = [], [False]
        value, err, stopped = _call(func, json.dumps(trace_args), user_files, max_lines,
                                    _recorder(user_files, max_lines, steps, max_steps, cut))
        out["trace"] = {"steps": steps, "truncated": cut[0], **_outcome(value, err, stopped)}
    return json.dumps(out)
`;
