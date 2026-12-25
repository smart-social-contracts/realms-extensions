"""Run a workflow's `run:` steps locally, as a dry run.

The steps come from the workflow file itself. They run with `bash -e`, as on a
runner, in a clone of a throwaway repository whose `origin` is a local bare
repository, so pushes land there and nothing reaches GitHub. The jobs run in file
order, each in its own clone, as on runners of their own: one job sees another's
files only through actions/upload-artifact and actions/download-artifact, which
copy them through a directory of the run (by name, or by the id an upload
returns); `after_job` may change an artifact between jobs. Other steps that `uses:` an action are
skipped (the clone stands in for actions/checkout). `gh`, `realms`, `pip`, `pipx`,
`npm`, `npx` and `node` are stubs that log their calls; the `gh` stub
records each release it is asked to create and, like GitHub for a draft, makes no
tag: with --verify-tag it refuses a tag that is not in the bare origin. With
stubs=False the steps use the real tools (network), for the steps that need the
real realms CLI.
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
_CONTEXT = re.compile(r"\b(?:github|steps|needs|runner|secrets|vars|env|inputs)(?:\.[A-Za-z_][A-Za-z0-9_-]*)+")


def git(cwd, *args, env=None):
    base = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@example.com",
                GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@example.com")
    base.update(env or {})
    return subprocess.run([REAL_GIT, "-C", str(cwd), *args], check=True, capture_output=True,
                          text=True, env=base).stdout.strip()


STUBS = {
    "gh": r'''#!/usr/bin/env python3
import hashlib, itertools, json, os, subprocess, sys, zipfile
args = sys.argv[1:]
record = {"argv": args}
if args[:2] == ["release", "create"]:
    tag = args[2]
    if "--verify-tag" in args and subprocess.run(
            [os.environ["REAL_GIT"], "--git-dir", os.environ["STUB_ORIGIN"], "rev-parse", "-q", "--verify",
             f"refs/tags/{tag}"], capture_output=True).returncode:
        sys.exit(f"tag {tag} doesn't exist in the repo")
    record["notes"] = open(args[args.index("--notes-file") + 1]).read()
    record["assets"] = {}  # each zip: the version in its manifest
    record["files"] = {}   # each attached file: its sha256
    for a in itertools.takewhile(lambda a: not a.startswith("--"), args[3:]):
        name = os.path.basename(a)
        record["files"][name] = hashlib.sha256(open(a, "rb").read()).hexdigest()
        if name == "checksums.txt":
            record["checksums"] = open(a).read()
        if a.endswith(".zip"):
            with zipfile.ZipFile(a) as z:
                record["assets"][name] = json.loads(z.read("manifest.json"))["version"]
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

    def run(self, workflow, inputs, job=None, skip=("Install dependencies",), only=None, stubs=True, after_job=None):
        """Run the workflow's jobs (job: only that one); only: just the steps of these names; after_job(job_id, run)
        is called once each job has passed."""
        self.runs += 1
        run_dir = self.root / f"run{self.runs}"
        (run_dir / "logs").mkdir(parents=True)
        return Run(self, self.workflow_dir / workflow, run_dir, inputs, job, skip, only, stubs, after_job).execute()


class Run:
    def __init__(self, workspace, workflow_path, run_dir, inputs, job, skip, only=None, stubs=True, after_job=None):
        self.w = workspace
        self.run_dir = run_dir
        self.logs = run_dir / "logs"
        self.artifacts = run_dir / "artifacts"  # one directory per upload, named by its id
        self.artifact_names = {}  # id: name
        self.after_job = after_job
        self.ws = None   # the clone of the job running, then of the last job run
        self.temp = None  # runner.temp of the job running
        self.sha = None  # the commit the run started on (github.sha)
        self.inputs = {k: str(v).lower() if isinstance(v, bool) else str(v) for k, v in inputs.items()}
        self.skip = skip
        self.only = only
        self.stubs = stubs
        self.outputs = {}  # the steps' outputs, of the job running
        self.needs = {}    # the outputs of each job run
        self.global_env = {}
        self.ran, self.skipped = [], []
        self.failed_step = None
        self.output = ""
        doc = yaml.safe_load(Path(workflow_path).read_text())
        self.jobs = {job: doc["jobs"][job]} if job else doc["jobs"]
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
        if parts[0] == "needs" and parts[2] == "outputs":
            return self.needs[parts[1]].get(parts[3], "")
        if path == "runner.temp":
            return str(self.temp)
        if parts[0] == "secrets":
            return "secret"
        if parts[0] == "vars":  # no repository variables are set
            return ""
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
        for job_id, job in self.jobs.items():
            self.ws = self.run_dir / job_id
            self.temp = self.run_dir / f"{job_id}-temp"  # outside the checkout, as on a runner
            self.temp.mkdir()
            git(self.run_dir, "clone", "-q", str(self.w.origin), str(self.ws))
            if self.sha is None:
                self.sha = git(self.ws, "rev-parse", "HEAD")
                for k, v in self.workflow_env.items():
                    self.global_env[k] = self.substitute(v)
            # Every job checks out the commit the run started on, as actions/checkout does.
            git(self.ws, "reset", "-q", "--hard", self.sha)
            self.outputs = {}
            self.run_steps(job_id, job["steps"])
            if not self.ok:
                break
            self.needs[job_id] = {k: self.substitute(v) for k, v in (job.get("outputs") or {}).items()}
            if self.after_job:
                self.after_job(job_id, self)
        return self

    def run_steps(self, job_id, steps):
        env_base = dict(os.environ)
        env_base.update(self.global_env)
        env_base.update(
            PATH=f"{self.w.bin}:{os.environ['PATH']}" if self.stubs else os.environ["PATH"],
            REAL_GIT=REAL_GIT, STUB_LOG=str(self.logs),
            STUB_ORIGIN=str(self.w.origin), GITHUB_WORKSPACE=str(self.ws), RUNNER_TEMP=str(self.temp),
            GITHUB_REPOSITORY=REPO, GITHUB_SHA=self.sha,
            GITHUB_STEP_SUMMARY=str(self.logs / "summary.md"),
            GIT_AUTHOR_NAME="runner", GIT_AUTHOR_EMAIL="runner@example.com",
            GIT_COMMITTER_NAME="runner", GIT_COMMITTER_EMAIL="runner@example.com",
        )
        for i, step in enumerate(steps):
            name = step.get("name", f"step {i}")
            if name in self.skip or (self.only is not None and name not in self.only):
                continue
            if not self.condition(step.get("if")):
                self.skipped.append(name)
                continue
            if "uses" in step:
                if not self.use(step):
                    self.failed_step = name
                    break
                continue
            out_file = self.logs / f"output-{job_id}-{i}"
            out_file.touch()
            env = dict(env_base, GITHUB_OUTPUT=str(out_file))
            for k, v in (step.get("env") or {}).items():
                env[k] = self.substitute(v)
            script = self.logs / f"step-{job_id}-{i}.sh"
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

    def use(self, step):
        """An action step: the artifact actions copy files; the others are stood in for. False if it fails."""
        action = step["uses"].split("@")[0]
        if action not in ("actions/upload-artifact", "actions/download-artifact"):
            return True
        params = {k: self.substitute(v) for k, v in (step.get("with") or {}).items()}
        if action == "actions/upload-artifact":
            return self.upload(params, step.get("id"))
        dest = self.ws / params.get("path", ".")  # an absolute path stays as it is
        if "artifact-ids" in params:
            ids = params["artifact-ids"].replace(",", " ").split()
            if not ids or any(i not in self.artifact_names for i in ids):
                self.output += f"\ndownload-artifact: no artifact with id {params['artifact-ids']!r}"
                return False
        else:
            ids = [i for i, n in self.artifact_names.items() if n == params["name"]][-1:]
        for i in ids:
            # By id, v4 puts each artifact in a directory named after it, unless merge-multiple is set.
            into = dest if "artifact-ids" not in params or params.get("merge-multiple", "").lower() == "true" \
                else dest / self.artifact_names[i]
            shutil.copytree(self.artifacts / i, into, dirs_exist_ok=True)
        return True

    def artifact(self, name):
        """The directory of the last artifact uploaded under this name."""
        return self.artifacts / [i for i, n in self.artifact_names.items() if n == name][-1]

    def upload(self, params, step_id=None):
        """Keep each file of `path` at its path in the workspace, as GitHub does when the paths' common
        ancestor is the workspace root. The step's output artifact-id names the upload."""
        artifact_id = str(len(self.artifact_names) + 1)
        self.artifact_names[artifact_id] = params["name"]
        if step_id:
            self.outputs.setdefault(step_id, {})["artifact-id"] = artifact_id
        store = self.artifacts / artifact_id
        store.mkdir(parents=True)
        for pattern in params["path"].split():
            found = list(self.ws.glob(pattern.rstrip("/")))
            if not found and params.get("if-no-files-found") == "error":
                self.output += f"\nupload-artifact: no files found for {pattern}"
                return False
            for path in found:
                for f in [path] if path.is_file() else [p for p in path.rglob("*") if p.is_file()]:
                    dest = store / f.relative_to(self.ws)
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(f, dest)
        return True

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
