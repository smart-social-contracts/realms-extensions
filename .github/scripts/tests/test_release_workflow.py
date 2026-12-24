"""Dry runs of .github/workflows/extensions-release.yml and publish-to-registry.yml.

Each test runs the workflow's own steps against a throwaway repository and a
local bare origin (see workflow_harness.py); nothing reaches GitHub.
"""

import json
import os
import zipfile
from pathlib import Path

import pytest

from workflow_harness import Workspace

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
    assert rel["argv"][2] == "v1.0.1"
    assert "--prerelease" not in rel["argv"]
    assert "Extensions Release v1.0.1" in rel["argv"]
    assert rel["assets"] == {"a.zip": "1.0.1", "b.zip": "2.0.1", "c.zip": "0.1.0"}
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


# --- publish-to-registry --------------------------------------------------------


def publish(w, extension):
    return w.run("publish-to-registry.yml", {"extension": extension},
                 vars={"FILE_REGISTRY_CANISTER_ID": "aaaaa-aa"}, skip=("Configure the publisher identity",))


def test_publish_refuses_a_candidate(w):
    w.write_extension("c", "0.1.1-rc.1")
    w.commit_and_push("a candidate manifest")
    run = publish(w, "c")
    assert not run.ok and run.failed_step == "Publish extensions to registry"
    assert "c v0.1.1-rc.1 is a release candidate" in run.output
    assert not run.calls("icp"), "nothing is uploaded"


def test_publish_uploads_a_real_version(w):
    run = ok(publish(w, "a"))
    icp = "\n".join(run.calls("icp"))
    assert "store_file" in icp and "publish_namespace" in icp and "ext/a/1.0.0" in icp


def with_files(w, ext, files):
    """Files of an extension's package (backend/…, frontend/…), committed."""
    for rel, content in files.items():
        path = w.seed / "extensions" / ext / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content if isinstance(content, bytes) else content.encode())
    w.commit_and_push(f"files of {ext}")


def published(run):
    return [line for line in run.calls("icp") if " publish_namespace " in line]


def uploaded(run):
    return [line for line in run.calls("icp") if " store_file " in line]


PACKAGE = {"backend/entry.py": "x = 1\n", "backend/lib/util.py": "y = 2\n", "frontend/index.js": "export {}\n",
           "frontend/style.css": "a {}\n"}


def test_publish_sends_every_file_of_a_package_then_publishes_it(w):
    with_files(w, "a", PACKAGE)
    run = ok(publish(w, "a"))
    sent = "\n".join(uploaded(run))
    for rel in ("manifest.json", *PACKAGE):
        assert f"\\\"path\\\": \\\"{rel}\\\"" in sent, rel
    assert len(published(run)) == 1 and "ext/a/1.0.0" in published(run)[0]


@pytest.mark.parametrize("refused", ["backend/lib/util.py", "frontend/index.js", "manifest.json"])
def test_a_file_the_registry_refuses_stops_its_package(w, refused):
    with_files(w, "a", PACKAGE)
    w.icp_replies((f'\\"path\\": \\"{refused}\\"', '("{\\"error\\": \\"File too large\\"}")', 0))
    run = publish(w, "a")
    assert not run.ok and run.failed_step == "Publish extensions to registry"
    assert "File too large" in run.output and f"the upload of {refused} failed" in run.output
    assert "a v1.0.0 is not published" in run.output and "1 failed" in run.output
    assert not published(run), "the namespace is not published"


def test_a_failed_upload_command_stops_its_package(w):
    with_files(w, "a", PACKAGE)
    w.icp_replies(('frontend/style.css', "Error: the replica rejected the call", 1))
    run = publish(w, "a")
    assert not run.ok and "the upload of frontend/style.css failed" in run.output
    assert "the replica rejected the call" in run.output
    assert not published(run)


def test_a_file_too_large_for_one_call_is_not_sent(w):
    with_files(w, "a", {"backend/entry.py": "x = 1\n", "frontend/big.js": b"/" * (256 * 1024 + 1)})
    run = publish(w, "a")
    assert not run.ok and "frontend/big.js is 262145 bytes" in run.output
    assert not any("frontend/big.js" in line for line in uploaded(run)) and not published(run)


def test_a_file_of_256_kib_is_sent_whole(w):
    with_files(w, "a", {"frontend/big.js": b"/" * (256 * 1024)})
    run = ok(publish(w, "a"))
    assert any("frontend/big.js" in line for line in uploaded(run)) and len(published(run)) == 1


def test_one_package_stopped_the_others_still_published_and_the_job_fails(w):
    with_files(w, "a", PACKAGE)
    with_files(w, "b", PACKAGE)
    w.icp_replies(("ext/a/1.0.0", '("{\\"error\\": \\"Not a publisher of ext/a/1.0.0\\"}")', 0))
    run = publish(w, "all")
    assert not run.ok and "2 published, 1 failed" in run.output
    assert sorted(line.split("ext/")[1].split("\\")[0] for line in published(run)) == ["b/2.0.0", "c/0.1.0"]


def test_a_refused_publish_namespace_fails_the_job(w):
    w.icp_replies((" publish_namespace ", '("{\\"error\\": \\"Namespace locked\\"}")', 0))
    run = publish(w, "a")
    assert not run.ok and "Namespace locked" in run.output and "Failed to publish namespace for a" in run.output


# --- the real realms CLI (network) ---------------------------------------------

REAL_CLI_STEPS = ("Install dependencies", "Discover extensions", "Clone realms framework",
                  "Install realms CLI", "Package extensions")


@pytest.mark.skipif(not os.environ.get("RELEASE_E2E"),
                    reason="clones realms-gos and installs its CLI: set RELEASE_E2E=1")
def test_install_and_package_with_the_real_realms_cli(tmp_path):
    """The steps the stubs stand in for, for real, on this repository's extensions."""
    repo = GITHUB_DIR.parent
    w = Workspace(tmp_path, GITHUB_DIR / "workflows", source=repo)
    run = ok(w.run(RELEASE, {"release_type": "rc"}, skip=(), only=REAL_CLI_STEPS, stubs=False))
    assert run.ran == list(REAL_CLI_STEPS)

    extensions = sorted(p.parent.name for p in (run.ws / "extensions").glob("*/manifest.json"))
    assert len(extensions) > 1
    assert sorted(p.stem for p in (run.ws / "releases").glob("*.zip")) == extensions
    for ext in extensions:
        with zipfile.ZipFile(run.ws / "releases" / f"{ext}.zip") as z:
            packaged = json.loads(z.read("manifest.json"))["version"]
        assert packaged == json.loads((run.ws / "extensions" / ext / "manifest.json").read_text())["version"]
