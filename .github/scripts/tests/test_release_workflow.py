"""Dry runs of .github/workflows/extensions-release.yml.

Each test runs the workflow's own steps against a throwaway repository and a
local bare origin (see workflow_harness.py); nothing reaches GitHub.
"""

import json
import os
import re
import subprocess
import zipfile
from pathlib import Path

import pytest
import yaml

from workflow_harness import REAL_GIT, Workspace

GITHUB_DIR = Path(__file__).resolve().parents[2]
RELEASE = "extensions-release.yml"


@pytest.fixture
def w(tmp_path):
    """Extensions a 1.0.0, b 2.0.0 and c 0.1.0, released (v1.0.0); then a and b change."""
    w = Workspace(tmp_path, GITHUB_DIR / "workflows", GITHUB_DIR / "scripts")
    w.write_extension("a", "1.0.0", code="a = 1\n")
    w.write_extension("b", "2.0.0", code="b = 1\n")
    w.write_extension("c", "0.1.0", code="c = 1\n")
    w.commit_and_push("base", tags=["a-v1.0.0", "b-v2.0.0", "c-v0.1.0"], lightweight_tags=["v1.0.0"])
    w.write_extension("a", code="a = 2\n")
    w.write_extension("b", code="b = 2\n")
    w.commit_and_push("a and b change")
    return w


def release(w, release_type, **inputs):
    inputs = {"release_type": release_type, "create_github_release": True, "capture_screenshots": True, **inputs}
    return w.run(RELEASE, inputs)


def ok(run):
    assert run.ok, f"failed at {run.failed_step}:\n{run.output}"
    return run


def drafted(rel):
    """A draft on a tag already pushed, whose checksums.txt lists every other asset with its sha256."""
    assert "--draft" in rel["argv"] and "--verify-tag" in rel["argv"]
    files = dict(rel["files"])
    del files["checksums.txt"]
    lines = [line.split() for line in rel["checksums"].splitlines() if line and not line.startswith("#")]
    assert {name: digest for digest, name in lines} == files
    return rel


# --- patch / minor / major ----------------------------------------------------


def test_patch_release(w):
    before = w.main_sha()
    run = ok(release(w, "patch"))

    main = w.main_sha()
    assert main != before and w.is_ancestor(before, main)
    assert (w.version_at(main, "a"), w.version_at(main, "b"), w.version_at(main, "c")) == ("1.0.1", "2.0.1", "0.1.0")
    assert {"a-v1.0.1", "b-v2.0.1"} <= w.tags()
    assert w.tag_commit("a-v1.0.1") == main
    [rel] = run.releases()
    drafted(rel)
    assert rel["argv"][2] == "v1.0.1"
    assert "--prerelease" not in rel["argv"]
    assert "Extensions Release v1.0.1" in rel["argv"]
    assert rel["assets"] == {"a.zip": "1.0.1", "b.zip": "2.0.1", "c.zip": "0.1.0"}
    assert set(rel["files"]) == {"a.zip", "b.zip", "c.zip", "checksums.txt"}
    assert w.tag_commit("v1.0.1") == main
    assert run.calls("npm"), "the screenshot step runs for a real release"


@pytest.mark.parametrize("kind, a, unified", [("minor", "1.1.0", "v1.1.0"), ("major", "2.0.0", "v2.0.0")])
def test_minor_and_major(w, kind, a, unified):
    run = ok(release(w, kind))
    assert w.version_at(w.main_sha(), "a") == a
    assert run.releases()[0]["argv"][2] == unified


# --- rc -----------------------------------------------------------------------


def test_candidate_never_touches_main(w):
    before = w.main_sha()
    run = ok(release(w, "rc"))

    assert w.main_sha() == before, "a candidate must not push to main"
    candidate = w.tag_commit("a-v1.0.1-rc.1")
    assert w.tag_commit("b-v2.0.1-rc.1") == candidate
    assert not w.is_ancestor(candidate, before)
    assert w.is_ancestor(before, candidate), "the candidate is main plus the version bumps"
    assert (w.version_at(candidate, "a"), w.version_at(candidate, "b"), w.version_at(candidate, "c")) == (
        "1.0.1-rc.1", "2.0.1-rc.1", "0.1.0")
    assert not any(t.startswith("c-v") and t != "c-v0.1.0" for t in w.tags()), "unchanged extensions get no tag"
    assert not {"a-v1.0.1", "b-v2.0.1", "v1.0.1"} & w.tags(), "no real version is made"

    [rel] = run.releases()
    drafted(rel)
    argv = rel["argv"]
    assert argv[2] == "v1.0.1-rc.1"
    assert "--prerelease" in argv and "--latest=false" in argv
    assert argv[argv.index("--target") + 1] == candidate
    assert w.tag_commit("v1.0.1-rc.1") == candidate
    assert "Extensions Release Candidate v1.0.1-rc.1 (staging only)" in argv
    assert rel["notes"].startswith("> [!WARNING]\n> **Release candidate, for staging only. Not a release.**")
    assert rel["assets"] == {"a.zip": "1.0.1-rc.1", "b.zip": "2.0.1-rc.1", "c.zip": "0.1.0"}
    assert not run.calls("npm"), "no screenshots for a candidate"
    assert "Capture marketplace screenshots" in run.skipped


def test_second_candidate_counts_up(w):
    ok(release(w, "rc"))
    w.write_extension("a", code="a = 3\n")
    w.commit_and_push("fix found on staging")
    run = ok(release(w, "rc"))
    assert w.version_at(w.tag_commit("a-v1.0.1-rc.2"), "a") == "1.0.1-rc.2"
    assert w.version_at(w.tag_commit("a-v1.0.1-rc.2"), "b") == "2.0.1-rc.2"
    assert run.releases()[0]["argv"][2] == "v1.0.1-rc.2"


def test_candidate_of_a_minor(w):
    run = ok(release(w, "rc", rc_bump="minor"))
    assert w.version_at(w.tag_commit("a-v1.1.0-rc.1"), "a") == "1.1.0-rc.1"
    assert run.releases()[0]["argv"][2] == "v1.1.0-rc.1"
    run = ok(release(w, "final"))
    assert w.version_at(w.main_sha(), "a") == "1.1.0"
    assert run.releases()[0]["argv"][2] == "v1.1.0"


def test_candidate_without_github_release(w):
    run = ok(release(w, "rc", create_github_release=False))
    assert not run.releases()
    assert "a-v1.0.1-rc.1" in w.tags()


# --- final --------------------------------------------------------------------


def test_final_releases_the_candidate(w):
    # The candidate's release stays a draft here (nothing signs it): a final reads only the tags.
    ok(release(w, "rc"))
    candidate = w.tag_commit("a-v1.0.1-rc.1")
    before = w.main_sha()
    run = ok(release(w, "final"))

    main = w.main_sha()
    assert w.is_ancestor(before, main) and main != before
    assert (w.version_at(main, "a"), w.version_at(main, "b"), w.version_at(main, "c")) == ("1.0.1", "2.0.1", "0.1.0")
    assert w.tag_commit("a-v1.0.1") == main
    # the final's code is the candidate's, version fields aside
    for ext in "abc":
        assert w.show(main, f"extensions/{ext}/code.py") == w.show(candidate, f"extensions/{ext}/code.py")
    [rel] = run.releases()
    drafted(rel)
    assert rel["argv"][2] == "v1.0.1"
    assert "--prerelease" not in rel["argv"]
    assert "Final of release candidate v1.0.1-rc.1" in rel["notes"]
    assert rel["assets"] == {"a.zip": "1.0.1", "b.zip": "2.0.1", "c.zip": "0.1.0"}
    assert run.calls("npm"), "the final captures screenshots like any real release"


def test_final_of_the_latest_candidate(w):
    ok(release(w, "rc"))
    w.write_extension("a", code="a = 3\n")
    w.commit_and_push("fix found on staging")
    ok(release(w, "rc"))
    run = ok(release(w, "final"))
    assert w.version_at(w.main_sha(), "a") == "1.0.1"
    assert "Final of release candidate v1.0.1-rc.2" in run.releases()[0]["notes"]


def test_nothing_to_candidate_after_a_final(w):
    ok(release(w, "rc"))
    ok(release(w, "final"))
    before, tags = w.main_sha(), w.tags()
    run = ok(release(w, "rc"))
    assert w.main_sha() == before and w.tags() == tags
    assert not run.releases()


def _refused(w, run, main_before, tags_before, message):
    assert not run.ok and run.failed_step == "Bump versions", run.output
    assert message in run.output, run.output
    assert w.main_sha() == main_before and w.tags() == tags_before, "a refused run changes nothing"
    assert not run.calls("gh")


def test_final_refuses_code_changed_after_the_candidate(w):
    ok(release(w, "rc"))
    w.write_extension("a", code="a = 'untested'\n")
    w.commit_and_push("a change after the candidate")
    main, tags = w.main_sha(), w.tags()
    _refused(w, release(w, "final"), main, tags, "extensions/a/code.py")


def test_final_refuses_an_extension_without_a_candidate(w):
    ok(release(w, "rc"))
    w.write_extension("c", code="c = 2\n")
    w.commit_and_push("c changes after the candidate")
    main, tags = w.main_sha(), w.tags()
    _refused(w, release(w, "final"), main, tags, "c changed since the last release but has no candidate")


def test_final_refuses_without_any_candidate(w):
    main, tags = w.main_sha(), w.tags()
    _refused(w, release(w, "final"), main, tags, "no open release candidate")


# --- real releases and candidates side by side -------------------------------


def test_patch_after_a_candidate_ignores_it(w):
    ok(release(w, "rc"))
    run = ok(release(w, "patch"))
    assert w.version_at(w.main_sha(), "a") == "1.0.1"
    assert run.releases()[0]["argv"][2] == "v1.0.1"


def test_a_candidate_version_on_main_is_refused(w):
    w.write_extension("c", "0.1.1-rc.1")
    w.commit_and_push("a candidate version committed to main by hand")
    main, tags = w.main_sha(), w.tags()
    _refused(w, release(w, "patch"), main, tags, "main holds real versions only")


# --- what the build job hands over -------------------------------------------------


def capture_runs(w, script):
    """The screenshot capture (`node <capture script> <changed ids>`, in the workspace) runs this sh script."""
    node = w.bin / "node"
    node.write_text("#!/bin/sh\nshift\n" + script + "\n")
    node.chmod(0o755)


def blob(w, ref, path):
    return subprocess.run([REAL_GIT, "--git-dir", str(w.origin), "cat-file", "blob", f"{ref}:{path}"],
                          check=True, capture_output=True).stdout


SET_MANIFEST_FIELD = (
    "python -c 'import json, sys; p = sys.argv[1]; d = json.load(open(p)); d[sys.argv[2]] = sys.argv[3]; "
    "json.dump(d, open(p, \"w\"), indent=2)'"
)


def test_screenshots_reach_the_release_commit(w):
    capture_runs(w, 'for ext; do mkdir -p "extensions/$ext/screenshots"; '
                    'printf "\\211PNG\\r\\n\\032\\n%s\\0" "$ext" > "extensions/$ext/screenshots/home.png"; '
                    f'{SET_MANIFEST_FIELD} "extensions/$ext/manifest.json" screenshots home.png; done')
    ok(release(w, "patch"))
    main = w.main_sha()
    for ext in "ab":
        assert blob(w, main, f"extensions/{ext}/screenshots/home.png") == b"\x89PNG\r\n\x1a\n" + ext.encode() + b"\0"
        assert json.loads(w.show(main, f"extensions/{ext}/manifest.json"))["screenshots"] == "home.png"
    assert w.version_at(main, "a") == "1.0.1"


@pytest.mark.parametrize("tamper, path", [
    ('echo "a = 3" >> extensions/a/code.py; git add extensions/a/code.py', "extensions/a/code.py"),
    ("echo x > .github/scripts/x.sh; git add .github/scripts/x.sh", ".github/scripts/x.sh"),
    ("mkdir -p extensions/c/screenshots; echo x > extensions/c/screenshots/s.png; git add extensions/c",
     "extensions/c/screenshots/s.png"),  # c was not bumped
    ("mkdir -p extensions/a/screenshots; ln -s ../../../.github extensions/a/screenshots/s.png",
     "extensions/a/screenshots/s.png"),  # not a plain file
    ("mkdir -p extensions/a/screenshots; echo x > extensions/a/screenshots/s.png; chmod +x extensions/a/screenshots/s.png",
     "extensions/a/screenshots/s.png"),
    (f"{SET_MANIFEST_FIELD} extensions/a/manifest.json entry other.py; git add extensions/a/manifest.json",
     "extensions/a/manifest.json"),  # a field other than the version and the screenshots
], ids=["code", "outside-extensions", "unbumped-extension", "symlink", "executable", "manifest-field"])
def test_a_release_commit_beyond_the_bumps_is_refused(w, tamper, path):
    capture_runs(w, tamper)
    main, tags = w.main_sha(), w.tags()
    run = release(w, "patch")
    assert not run.ok and run.failed_step == "Commit and push version bumps", run.output
    assert f"manifests and screenshots, not: {path}" in run.output, run.output
    assert w.main_sha() == main and w.tags() == tags, "a refused run changes nothing"
    assert not run.releases()


def test_an_asset_beyond_the_zips_is_refused(w):
    capture_runs(w, "mkdir -p releases; echo x > releases/install.sh")
    main, tags = w.main_sha(), w.tags()
    run = release(w, "patch")
    assert not run.ok and run.failed_step == "Check what the build handed over", run.output
    assert "> f releases/install.sh" in run.output, run.output
    assert w.main_sha() == main and w.tags() == tags, "a refused run changes nothing"
    assert not run.releases()


@pytest.mark.parametrize("extra", [".git/hooks/pre-commit", ".github/scripts/extension_versions.py"])
def test_an_artifact_with_other_files_is_refused(w, extra):
    """Files the artifact holds beyond the release's never reach the release job's checkout."""
    marker = w.root / "hook-ran"

    def tamper(job_id, run):
        if job_id == "build":
            f = run.artifact("release-files") / extra
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_text(f"#!/bin/sh\ntouch {marker}\n")
            f.chmod(0o755)

    main, tags = w.main_sha(), w.tags()
    run = w.run(RELEASE, {"release_type": "patch", "create_github_release": True, "capture_screenshots": True},
                after_job=tamper)
    assert not run.ok and run.failed_step == "Check what the build handed over", run.output
    assert f"> f {extra}" in run.output, run.output
    assert run.ws.name == "release"
    assert not (run.ws / extra).exists() or (run.ws / extra).read_text() != f"#!/bin/sh\ntouch {marker}\n"
    assert not marker.exists()
    assert w.main_sha() == main and w.tags() == tags, "a refused run changes nothing"
    assert not run.releases()


def test_the_release_job_takes_the_build_jobs_upload_by_id(w):
    """An artifact uploaded later under the same name is not the one the release job takes."""
    def reupload(job_id, run):
        if job_id == "build":
            run.upload({"name": "release-files", "path": "version_summary.txt"})

    ok(w.run(RELEASE, {"release_type": "patch", "create_github_release": True, "capture_screenshots": True},
             after_job=reupload))
    assert w.version_at(w.main_sha(), "a") == "1.0.1"


# --- the workflow file -----------------------------------------------------------


def workflow():
    return yaml.safe_load((GITHUB_DIR / "workflows" / RELEASE).read_text())


def test_only_the_release_job_may_write():
    doc = workflow()
    assert doc["permissions"] == {"contents": "read"}
    assert {job: spec["permissions"] for job, spec in doc["jobs"].items()} == {
        "build": {"contents": "read"}, "release": {"contents": "write"}}


def test_the_release_job_builds_nothing():
    """It commits and attaches the build job's files: no package manager, interpreter or packaging runs in it."""
    steps = workflow()["jobs"]["release"]["steps"]
    assert [step["uses"].split("@")[0] for step in steps if "uses" in step] == [
        "actions/checkout", "actions/download-artifact"]
    scripts = "\n".join(step.get("run", "") for step in steps)
    assert not re.search(r"\b(pip|pipx|npm|npx|node|python3?|realms extension package)\b", scripts)


FILES = sorted((GITHUB_DIR / "workflows").iterdir()) + sorted(GITHUB_DIR.glob("actions/*/action.yml"))


@pytest.mark.parametrize("path", FILES, ids=lambda path: path.relative_to(GITHUB_DIR).as_posix())
def test_a_workflow_reads_only_and_what_it_runs_has_a_version(path):
    """But for the jobs named here, whose own block says what they write."""
    text = path.read_text()
    assert path.name == "action.yml" or "\npermissions:\n  contents: read\n" in text
    writes = {"extensions-release.yml": 1, "release-verify.yml": 1}
    assert len(re.findall(r": write\b", text)) == writes.get(path.name, 0)
    for action in re.findall(r"uses: +(?!\./)(\S+)", text):
        assert re.fullmatch(r"[\w./-]+@[0-9a-f]{40}", action), action
    for packages in re.findall(r"pip install (?!-[re] )(.+)", text):
        assert all("==" in package for package in packages.split()), packages


def test_run_scripts_take_inputs_through_env():
    for job in workflow()["jobs"].values():
        for step in job["steps"]:
            assert "${{" not in step.get("run", ""), step["name"]


# --- the real realms CLI (network) ---------------------------------------------

REAL_CLI_STEPS = ("Install dependencies", "Discover extensions", "Clone realms framework",
                  "Install realms CLI", "Package extensions")


@pytest.mark.skipif(not os.environ.get("RELEASE_E2E"),
                    reason="clones realms-gos and installs its CLI: set RELEASE_E2E=1")
def test_install_and_package_with_the_real_realms_cli(tmp_path):
    """The steps the stubs stand in for, for real, on this repository's extensions."""
    repo = GITHUB_DIR.parent
    w = Workspace(tmp_path, GITHUB_DIR / "workflows", source=repo)
    run = ok(w.run(RELEASE, {"release_type": "rc"}, job="build", skip=(), only=REAL_CLI_STEPS, stubs=False))
    assert run.ran == list(REAL_CLI_STEPS)

    extensions = sorted(p.parent.name for p in (run.ws / "extensions").glob("*/manifest.json"))
    assert len(extensions) > 1
    assert sorted(p.stem for p in (run.ws / "releases").glob("*.zip")) == extensions
    for ext in extensions:
        with zipfile.ZipFile(run.ws / "releases" / f"{ext}.zip") as z:
            packaged = json.loads(z.read("manifest.json"))["version"]
        assert packaged == json.loads((run.ws / "extensions" / ext / "manifest.json").read_text())["version"]
