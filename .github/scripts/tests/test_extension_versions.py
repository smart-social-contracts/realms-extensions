"""Unit tests for .github/scripts/extension_versions.py (no network, no GitHub)."""

import json
import os
import subprocess
import sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import extension_versions as ev  # noqa: E402


# --- patch / minor / major: what the workflow always did ---------------------


@pytest.mark.parametrize(
    "release_type, current, expected",
    [
        ("patch", "1.16.0", "1.16.1"),
        ("minor", "1.16.3", "1.17.0"),
        ("major", "1.16.3", "2.0.0"),
        ("patch", "0.1.4", "0.1.5"),
        ("patch", "1.0.23", "1.0.24"),
    ],
)
def test_real_bumps(release_type, current, expected):
    assert ev.next_version(release_type, current, set(), "x-v") == expected


def test_real_bump_ignores_candidate_tags():
    tags = {"x-v1.16.1-rc.1", "x-v1.16.1-rc.2"}
    assert ev.next_version("patch", "1.16.0", tags, "x-v") == "1.16.1"


@pytest.mark.parametrize("bad", ["1.16.1-rc.1", "1.16", "v1.16.0", "01.2.3", "", None])
def test_only_real_versions_are_bumped(bad):
    with pytest.raises(ev.Refusal):
        ev.next_version("patch", bad, set(), "x-v")


# --- rc ----------------------------------------------------------------------


def test_first_candidate():
    assert ev.next_version("rc", "1.16.0", set(), "realm_settings-v") == "1.16.1-rc.1"


def test_next_candidate_counts_up():
    tags = {"realm_settings-v1.16.1-rc.1", "realm_settings-v1.16.1-rc.2"}
    assert ev.next_version("rc", "1.16.0", tags, "realm_settings-v") == "1.16.1-rc.3"


def test_candidate_counter_is_numeric_not_lexical():
    tags = {f"x-v1.0.1-rc.{n}" for n in range(1, 11)}
    assert ev.next_version("rc", "1.0.0", tags, "x-v") == "1.0.1-rc.11"


def test_candidate_counter_is_per_extension_and_per_base():
    tags = {
        "other-v1.16.1-rc.7",  # another extension
        "x-v1.16.2-rc.4",  # another base
        "x_y-v1.16.1-rc.5",  # an id that starts with x
        "x-v1.16.1-rc.1",
    }
    assert ev.next_version("rc", "1.16.0", tags, "x-v") == "1.16.1-rc.2"


@pytest.mark.parametrize("rc_bump, expected", [("patch", "1.16.1-rc.1"), ("minor", "1.17.0-rc.1"), ("major", "2.0.0-rc.1")])
def test_rc_bump(rc_bump, expected):
    assert ev.next_version("rc", "1.16.0", set(), "x-v", rc_bump) == expected


def test_no_candidate_of_a_released_version():
    with pytest.raises(ev.Refusal, match="already released"):
        ev.next_version("rc", "1.16.0", {"x-v1.16.1"}, "x-v")


def test_candidate_of_a_candidate_is_refused():
    with pytest.raises(ev.Refusal):
        ev.next_version("rc", "1.16.1-rc.1", set(), "x-v")


@pytest.mark.parametrize(
    "tag",
    ["x-v1.16.1-rc1", "x-v1.16.1-rc.0", "x-v1.16.1-rc.01", "x-v1.16.1-beta.1", "x-v1.16.1-rc.1+b"],
)
def test_only_rc_dot_n_tags_count(tag):
    assert ev.next_version("rc", "1.16.0", {tag}, "x-v") == "1.16.1-rc.1"


# --- final -------------------------------------------------------------------


def test_final_takes_the_candidate_version():
    on_commit = {"x-v1.16.1-rc.2", "y-v2.0.1-rc.2", "v1.0.3-rc.2"}
    assert ev.final_version("x", "1.16.0", on_commit, on_commit) == "1.16.1"


def test_final_of_a_minor_candidate():
    assert ev.final_version("x", "1.16.0", {"x-v1.17.0-rc.1"}, set()) == "1.17.0"


def test_final_needs_a_candidate_on_the_candidate_commit():
    with pytest.raises(ev.Refusal, match="no candidate"):
        ev.final_version("x", "1.16.0", {"y-v2.0.1-rc.1"}, set())


def test_final_ignores_a_closed_candidate():
    # 1.16.1-rc.2 was finalised (main says 1.16.1): no open candidate left.
    with pytest.raises(ev.Refusal, match="no candidate"):
        ev.final_version("x", "1.16.1", {"x-v1.16.1-rc.2"}, set())


def test_final_refuses_a_released_version():
    with pytest.raises(ev.Refusal, match="already released"):
        ev.final_version("x", "1.16.0", {"x-v1.16.1-rc.2"}, {"x-v1.16.1"})


# --- unified release tag -----------------------------------------------------

EXISTING = {"v1.0.0", "v1.0.1", "v1.0.2", "v2025-11-08-minor", "v2025-11-08-patch", "voting-v1.0.3"}


@pytest.mark.parametrize("release_type, expected", [("patch", "v1.0.3"), ("minor", "v1.1.0"), ("major", "v2.0.0")])
def test_unified_real(release_type, expected):
    assert ev.unified_tag(release_type, EXISTING) == expected


def test_unified_real_without_releases():
    assert ev.unified_tag("patch", {"voting-v1.0.3"}) == "v1.0.0"


def test_unified_real_ignores_candidates():
    assert ev.unified_tag("patch", EXISTING | {"v1.0.3-rc.1", "v1.0.3-rc.2"}) == "v1.0.3"


def test_unified_is_numeric_not_lexical():
    assert ev.unified_tag("patch", {"v1.0.9", "v1.0.10"}) == "v1.0.11"


def test_unified_rc():
    assert ev.unified_tag("rc", EXISTING) == "v1.0.3-rc.1"
    assert ev.unified_tag("rc", EXISTING | {"v1.0.3-rc.1"}) == "v1.0.3-rc.2"
    assert ev.unified_tag("rc", EXISTING, "minor") == "v1.1.0-rc.1"


def test_unified_final_takes_the_candidate_run():
    assert ev.unified_tag("final", EXISTING, "patch", {"v1.1.0-rc.2"}) == "v1.1.0"


def test_unified_final_without_a_unified_candidate():
    assert ev.unified_tag("final", EXISTING, "patch", set()) == "v1.0.3"


# --- the final check, on a real git repository -------------------------------


def _git(repo, *args):
    env = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@example.com",
               GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@example.com")
    return subprocess.run(("git", "-C", str(repo)) + args, check=True, capture_output=True, text=True, env=env).stdout


def _manifest(repo, ext, version, **extra):
    path = repo / "extensions" / ext / "manifest.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"name": ext, "version": version, **extra}, indent=2) + "\n")


@pytest.fixture
def repo(tmp_path, monkeypatch):
    """main with extensions a (1.0.0) and b (2.0.0), and a candidate commit off main for a."""
    _git(tmp_path, "init", "-q", "-b", "main")
    _manifest(tmp_path, "a", "1.0.0")
    _manifest(tmp_path, "b", "2.0.0")
    (tmp_path / "extensions" / "a" / "code.py").write_text("x = 1\n")
    _git(tmp_path, "add", "-A")
    _git(tmp_path, "commit", "-q", "-m", "main")
    _git(tmp_path, "checkout", "-q", "--detach")
    _manifest(tmp_path, "a", "1.0.1-rc.1")
    _git(tmp_path, "commit", "-q", "-am", "candidate")
    _git(tmp_path, "tag", "-a", "a-v1.0.1-rc.1", "-m", "a candidate")
    candidate = _git(tmp_path, "rev-parse", "HEAD").strip()
    _git(tmp_path, "checkout", "-q", "main")
    monkeypatch.chdir(tmp_path)
    return tmp_path, candidate


def test_check_final_passes_on_the_candidates_code(repo):
    path, candidate = repo
    assert ev.latest_candidate_commit() == candidate
    ev.check_final(["a"], candidate)
    assert ev.main(["next", "--type", "final", "--ext-id", "a", "--current", "1.0.0"]) == 0


def test_check_final_refuses_new_code(repo):
    path, candidate = repo
    (path / "extensions" / "a" / "code.py").write_text("x = 2\n")
    _git(path, "commit", "-q", "-am", "a change after the candidate")
    with pytest.raises(ev.Refusal, match="extensions/a/code.py"):
        ev.check_final(["a"], candidate)


def test_check_final_refuses_a_manifest_change_beyond_the_version(repo):
    path, candidate = repo
    _manifest(path, "a", "1.0.0", description="new")
    _git(path, "commit", "-q", "-am", "manifest change")
    with pytest.raises(ev.Refusal, match="extensions/a/manifest.json"):
        ev.check_final(["a"], candidate)


def test_check_final_refuses_an_extension_without_a_candidate(repo):
    path, candidate = repo
    _manifest(path, "b", "2.0.0", description="changed")
    _git(path, "commit", "-q", "-am", "b changed")
    with pytest.raises(ev.Refusal, match="extensions/b/manifest.json"):
        ev.check_final(["a", "b"], candidate)


def test_a_finalised_candidate_is_closed(repo):
    path, candidate = repo
    _manifest(path, "a", "1.0.1")
    _git(path, "commit", "-q", "-am", "final")
    with pytest.raises(ev.Refusal, match="no open release candidate"):
        ev.latest_candidate_commit()


def test_the_newest_candidate_run_wins(repo):
    path, first = repo
    _git(path, "checkout", "-q", "--detach")
    _manifest(path, "a", "1.0.1-rc.2")
    _git(path, "commit", "-q", "-am", "second candidate")
    # Annotated tags sort by tagger date, which has one-second resolution.
    env_date = "2030-01-01T00:00:00+00:00"
    subprocess.run(["git", "-C", str(path), "tag", "-a", "a-v1.0.1-rc.2", "-m", "a candidate"], check=True,
                   env=dict(os.environ, GIT_COMMITTER_DATE=env_date, GIT_COMMITTER_NAME="t",
                            GIT_COMMITTER_EMAIL="t@example.com"))
    second = _git(path, "rev-parse", "HEAD").strip()
    _git(path, "checkout", "-q", "main")
    assert second != first
    assert ev.latest_candidate_commit() == second


def test_candidates_in_the_same_second(repo):
    # Tag dates have one-second resolution: two quick candidate runs tie on the date.
    path, first = repo
    date = _git(path, "for-each-ref", "--format=%(creatordate:iso-strict)", "refs/tags/a-v1.0.1-rc.1").strip()
    _git(path, "checkout", "-q", "--detach")
    _manifest(path, "a", "1.0.1-rc.2")
    _git(path, "commit", "-q", "-am", "second candidate")
    subprocess.run(["git", "-C", str(path), "tag", "-a", "a-v1.0.1-rc.2", "-m", "a candidate"], check=True,
                   env=dict(os.environ, GIT_COMMITTER_DATE=date, GIT_COMMITTER_NAME="t",
                            GIT_COMMITTER_EMAIL="t@example.com"))
    second = _git(path, "rev-parse", "HEAD").strip()
    _git(path, "checkout", "-q", "main")
    assert _git(path, "for-each-ref", "--format=%(creatordate:unix)", "refs/tags/a-v1.0.1-rc.2").strip() == \
        _git(path, "for-each-ref", "--format=%(creatordate:unix)", "refs/tags/a-v1.0.1-rc.1").strip()
    assert ev.latest_candidate_commit() == second


def test_cli_refusal_exits_1(repo, capsys):
    assert ev.main(["next", "--type", "final", "--ext-id", "b", "--current", "2.0.0"]) == 1
    assert "no candidate" in capsys.readouterr().err
