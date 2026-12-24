"""Run a workflow's `run:` steps locally, as a dry run.

The steps come from the workflow file itself. They run with `bash -e`, as on a
runner, in a clone of a throwaway repository whose `origin` is a local bare
repository, so pushes land there and nothing reaches GitHub. Steps that `uses:`
an action are skipped (the clone stands in for actions/checkout). `gh`, `realms`,
`pip`, `pipx`, `npm`, `npx`, `node` and `icp` are stubs that log their calls; the `gh`
stub creates a release's tag in the bare origin like GitHub does (at --target,
else at main). With stubs=False the steps use the real tools (network), for the
steps that need the real realms CLI.
"""

import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import yaml

REPO = "smart-social-contracts/realms-extensions"
REAL_GIT = shutil.which("git")

_EXPR = re.compile(r"\$\{\{\s*(.*?)\s*\}\}", re.S)
_CONTEXT = re.compile(r"\b(?:github|steps|secrets|vars|env|inputs)(?:\.[A-Za-z_][A-Za-z0-9_-]*)+")


def git(cwd, *args, env=None):
    base = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@example.com",
                GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@example.com")
    base.update(env or {})
    return subprocess.run([REAL_GIT, "-C", str(cwd), *args], check=True, capture_output=True,
                          text=True, env=base).stdout.strip()


STUBS = {
    "gh": r'''#!/usr/bin/env python3
import json, os, subprocess, sys, zipfile
args = sys.argv[1:]
record = {"argv": args}
if args[:2] == ["release", "create"]:
    tag = args[2]
    record["notes"] = open(args[args.index("--notes-file") + 1]).read()
    record["assets"] = {}
    for a in args[3:]:
        if a.endswith(".zip"):
            with zipfile.ZipFile(a) as z:
                record["assets"][os.path.basename(a)] = json.loads(z.read("manifest.json"))["version"]
    target = args[args.index("--target") + 1] if "--target" in args else "refs/heads/main"
    subprocess.run([os.environ["REAL_GIT"], "--git-dir", os.environ["STUB_ORIGIN"], "tag", tag, target], check=True)
with open(os.path.join(os.environ["STUB_LOG"], "gh.jsonl"), "a") as f:
    f.write(json.dumps(record) + "\n")
''',
    "realms": r'''#!/usr/bin/env python3
import os, sys, zipfile
args = sys.argv[1:]
assert args[:2] == ["extension", "package"], args
ext = args[args.index("--extension-id") + 1]
src = args[args.index("--source-dir") + 1]
with zipfile.ZipFile(f"{ext}.zip", "w") as z:
    z.write(os.path.join(src, "manifest.json"), "manifest.json")
''',
    "git": '''#!/bin/sh
# A clone of realms-gos (the realms CLI) is only an empty directory here.
if [ "$1" = clone ]; then
  case "$*" in *realms-gos*) eval "last=\\${$#}"; mkdir -p "$last"; exit 0 ;; esac
fi
exec "$REAL_GIT" "$@"
''',
}
STUBS["icp"] = r'''#!/usr/bin/env python3
# Logs each call, with the content of its --args-file, and answers it as $STUB_ICP_REPLIES says: a JSON list of
# [text in the call, reply, exit code], the first match wins; any other call gets a reply that holds no error.
import json, os, sys
args = sys.argv[1:]
line = " ".join(args)
if "--args-file" in args:
    with open(args[args.index("--args-file") + 1]) as f:
        line += " " + f.read().strip()
with open(os.path.join(os.environ["STUB_LOG"], "icp.log"), "a") as f:
    f.write(line + "\n")
reply, code = '("{\\"ok\\": true}")', 0
rules = os.environ.get("STUB_ICP_REPLIES", "")
if rules and os.path.exists(rules):
    for text, answer, exit_code in json.load(open(rules)):
        if text in line:
            reply, code = answer, exit_code
            break
print(reply)
sys.exit(code)
'''
LOGGING_STUBS = ("pip", "pipx", "npm", "npx", "node")


class Workspace:
    """A bare origin with extensions, and fresh clones of it, one per run."""

    def __init__(self, root: Path, workflow_dir: Path, scripts_dir: Path = None, source: Path = None):
        """A new repository, or with source: a clone of that repository as origin."""
        self.root = root
        self.workflow_dir = workflow_dir
        self.origin = root / "origin.git"
        self.seed = root / "seed"
        self.bin = root / "bin"
        self.runs = 0
        self._stubs()
        if source is not None:
            git(root, "clone", "-q", "--bare", str(source), str(self.origin))
            return
        git(root, "init", "-q", "--bare", "-b", "main", str(self.origin))
        git(root, "init", "-q", "-b", "main", str(self.seed))
        git(self.seed, "remote", "add", "origin", str(self.origin))
        shutil.copytree(scripts_dir, self.seed / ".github" / "scripts",
                        ignore=shutil.ignore_patterns("tests", "__pycache__"))

    def _stubs(self):
        self.bin.mkdir()
        for name, body in STUBS.items():
            (self.bin / name).write_text(body)
        for name in LOGGING_STUBS:
            (self.bin / name).write_text(f'#!/bin/sh\necho "$*" >> "$STUB_LOG/{name}.log"\n')
        (self.bin / "python").write_text(f'#!/bin/sh\nexec "{shutil.which("python3")}" "$@"\n')
        for f in self.bin.iterdir():
            f.chmod(0o755)

    # --- the repository on "GitHub" ---------------------------------------

    def write_extension(self, ext, version=None, code=None, **manifest):
        d = self.seed / "extensions" / ext
        d.mkdir(parents=True, exist_ok=True)
        path = d / "manifest.json"
        data = json.loads(path.read_text()) if path.exists() else {"name": ext.title()}
        if version is not None:
            data["version"] = version
        data.update(manifest)
        path.write_text(json.dumps(data, indent=2) + "\n")
        if code is not None:
            (d / "code.py").write_text(code)

    def icp_replies(self, *rules):
        """How the icp stub answers: (text in the call, reply, exit code), the first match wins."""
        (self.root / "icp-replies.json").write_text(json.dumps([list(r) for r in rules]))

    def commit_and_push(self, message, tags=(), lightweight_tags=()):
        if self.main_sha():  # the workflow may have pushed to main since
            git(self.seed, "pull", "-q", "--ff-only", "origin", "main")
        git(self.seed, "add", "-A")
        git(self.seed, "commit", "-q", "-m", message)
        for t in tags:
            git(self.seed, "tag", "-a", t, "-m", t)
        for t in lightweight_tags:
            git(self.seed, "tag", t)
        git(self.seed, "push", "-q", "origin", "main", "--tags")

    def main_sha(self):
        try:
            return git(self.origin, "rev-parse", "refs/heads/main")
        except subprocess.CalledProcessError:
            return ""

    def tags(self):
        return set(git(self.origin, "tag", "-l").split())

    def tag_commit(self, tag):
        return git(self.origin, "rev-parse", f"{tag}^{{commit}}")

    def show(self, ref, path):
        return git(self.origin, "show", f"{ref}:{path}")

    def version_at(self, ref, ext):
        return json.loads(self.show(ref, f"extensions/{ext}/manifest.json"))["version"]

    def is_ancestor(self, a, b):
        return subprocess.run([REAL_GIT, "--git-dir", str(self.origin), "merge-base", "--is-ancestor", a, b]).returncode == 0

    # --- a workflow run ------------------------------------------------------

    def run(self, workflow, inputs, job=None, vars=None, skip=("Install dependencies",), only=None, stubs=True):
        """Run the workflow's steps in a fresh clone; only: just the steps of these names."""
        self.runs += 1
        run_dir = self.root / f"run{self.runs}"
        ws, logs = run_dir / "ws", run_dir / "logs"
        logs.mkdir(parents=True)
        git(self.root, "clone", "-q", str(self.origin), str(ws))
        return Run(self, self.workflow_dir / workflow, ws, logs, inputs, job, vars or {}, skip, only,
                   stubs).execute()


class Run:
    def __init__(self, workspace, workflow_path, ws, logs, inputs, job, vars, skip, only=None, stubs=True):
        self.w = workspace
        self.ws, self.logs = ws, logs
        self.inputs = {k: str(v).lower() if isinstance(v, bool) else str(v) for k, v in inputs.items()}
        self.vars = vars
        self.skip = skip
        self.only = only
        self.stubs = stubs
        self.outputs = {}
        self.global_env = {}
        self.ran, self.skipped = [], []
        self.failed_step = None
        self.output = ""
        doc = yaml.safe_load(Path(workflow_path).read_text())
        jobs = doc["jobs"]
        self.steps = jobs[job or next(iter(jobs))]["steps"]
        self.workflow_env = doc.get("env", {}) or {}

    def resolve(self, path):
        parts = path.split(".")
        if parts[:3] == ["github", "event", "inputs"]:
            return self.inputs.get(parts[3], "")
        if parts[0] == "inputs":
            return self.inputs.get(parts[1], "")
        if path == "github.repository":
            return REPO
        if path == "github.sha":
            return self.sha
        if parts[0] == "steps" and parts[2] == "outputs":
            return self.outputs.get(parts[1], {}).get(parts[3], "")
        if parts[0] == "secrets":
            return "secret"
        if parts[0] == "vars":
            return self.vars.get(parts[1], "")
        if parts[0] == "env":
            return self.global_env.get(parts[1], "")
        raise KeyError(path)

    def evaluate(self, expr):
        py = expr.replace("&&", " and ").replace("||", " or ")
        py = _CONTEXT.sub(lambda m: f"R({m.group(0)!r})", py)
        value = eval(py, {"R": self.resolve, "__builtins__": {}})  # noqa: S307 (our own workflow)
        if isinstance(value, bool):
            return "true" if value else "false"
        return "" if value is None else str(value)

    def substitute(self, text):
        return _EXPR.sub(lambda m: self.evaluate(m.group(1)), str(text))

    def condition(self, cond):
        if cond is None:
            return True
        inner = _EXPR.fullmatch(str(cond).strip())
        value = self.evaluate(inner.group(1) if inner else str(cond))
        return value not in ("", "false", "0")

    def execute(self):
        self.sha = git(self.ws, "rev-parse", "HEAD")
        for k, v in self.workflow_env.items():
            self.global_env[k] = self.substitute(v)
        env_base = dict(os.environ)
        env_base.update(self.global_env)
        env_base.update(
            PATH=f"{self.w.bin}:{os.environ['PATH']}" if self.stubs else os.environ["PATH"],
            REAL_GIT=REAL_GIT, STUB_LOG=str(self.logs), STUB_ICP_REPLIES=str(self.w.root / "icp-replies.json"),
            STUB_ORIGIN=str(self.w.origin), GITHUB_WORKSPACE=str(self.ws),
            GITHUB_STEP_SUMMARY=str(self.logs / "summary.md"),
            GIT_AUTHOR_NAME="runner", GIT_AUTHOR_EMAIL="runner@example.com",
            GIT_COMMITTER_NAME="runner", GIT_COMMITTER_EMAIL="runner@example.com",
        )
        for i, step in enumerate(self.steps):
            name = step.get("name", f"step {i}")
            if "uses" in step or name in self.skip or (self.only is not None and name not in self.only):
                continue
            if not self.condition(step.get("if")):
                self.skipped.append(name)
                continue
            out_file = self.logs / f"output-{i}"
            out_file.touch()
            env = dict(env_base, GITHUB_OUTPUT=str(out_file))
            for k, v in (step.get("env") or {}).items():
                env[k] = self.substitute(v)
            script = self.logs / f"step-{i}.sh"
            script.write_text(self.substitute(step["run"]))
            proc = subprocess.run(["bash", "-e", str(script)], cwd=self.ws, env=env,
                                  capture_output=True, text=True)
            self.output += f"\n### {name}\n{proc.stdout}{proc.stderr}"
            self.ran.append(name)
            if "id" in step:
                self.outputs[step["id"]] = parse_outputs(out_file.read_text())
            if proc.returncode != 0 and not step.get("continue-on-error"):
                self.failed_step = name
                break
        return self

    @property
    def ok(self):
        return self.failed_step is None

    def calls(self, tool):
        path = self.logs / (f"{tool}.jsonl" if tool == "gh" else f"{tool}.log")
        if not path.exists():
            return []
        lines = path.read_text().splitlines()
        return [json.loads(line) for line in lines] if tool == "gh" else lines

    def releases(self):
        return [c for c in self.calls("gh") if c["argv"][:2] == ["release", "create"]]


def parse_outputs(text):
    outputs, lines, i = {}, text.splitlines(), 0
    while i < len(lines):
        line = lines[i]
        if "<<" in line and ("=" not in line or line.index("<<") < line.index("=")):
            key, delim = line.split("<<", 1)
            j = lines.index(delim, i + 1)
            outputs[key] = "\n".join(lines[i + 1:j])
            i = j + 1
            continue
        if "=" in line:
            key, value = line.split("=", 1)
            outputs[key] = value
        i += 1
    return outputs
