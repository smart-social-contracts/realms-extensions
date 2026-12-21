#!/usr/bin/env python3
"""Versions for .github/workflows/extensions-release.yml.

A real version is X.Y.Z. A release candidate is X.Y.Z-rc.N: the real version it
leads to, plus a counter. A candidate is committed on a commit off main and only
its tags are pushed, so every manifest.json on main holds a real version.

Per extension (tags <ext_id>-v<version>):
  next --type patch|minor|major   1.16.0 -> 1.16.1 / 1.17.0 / 2.0.0, as always
  next --type rc                  1.16.0 -> 1.16.1-rc.1, then 1.16.1-rc.2
                                  (--rc-bump says which part: patch, minor or major)
  next --type final               1.16.0 -> 1.16.1: the version of the extension's
                                  candidate in the latest candidate run, not bumped again
The unified release (tags v<version>):
  unified --type ...              v1.0.2 -> v1.0.3, or v1.0.3-rc.1, -rc.2, ...;
                                  a final takes the version of its candidate run
Before a final:
  check-final <ext_id>...         main's extensions/ must be the latest candidate's,
                                  but for the candidates' version fields; prints the
                                  candidate commit

Refusals exit 1 with the reason on stderr.
"""

import argparse
import json
import re
import subprocess
import sys

REAL_TYPES = ("patch", "minor", "major")
TYPES = REAL_TYPES + ("rc", "final")
_NUM = r"(?:0|[1-9][0-9]*)"
REAL_RE = re.compile(rf"^({_NUM})\.({_NUM})\.({_NUM})$")
CANDIDATE_RE = re.compile(rf"^({_NUM}\.{_NUM}\.{_NUM})-rc\.([1-9][0-9]*)$")
EXTENSIONS_DIR = "extensions"


class Refusal(Exception):
    """The release must not go on; the message says why and what to do."""


# --- versions (no git) -------------------------------------------------------


def parse_real(version):
    m = REAL_RE.match(version or "")
    if not m:
        raise Refusal(f"'{version}' is not a real version X.Y.Z")
    return tuple(int(p) for p in m.groups())


def bump(version, part):
    major, minor, patch = parse_real(version)
    if part == "major":
        return f"{major + 1}.0.0"
    if part == "minor":
        return f"{major}.{minor + 1}.0"
    if part == "patch":
        return f"{major}.{minor}.{patch + 1}"
    raise Refusal(f"unknown bump '{part}'")


def candidates(tags, prefix):
    """(base, n, tag) for each tag that is prefix + X.Y.Z-rc.N."""
    found = []
    for tag in tags:
        if tag.startswith(prefix):
            m = CANDIDATE_RE.match(tag[len(prefix):])
            if m:
                found.append((m.group(1), int(m.group(2)), tag))
    return found


def next_candidate(base, tags, prefix):
    """base-rc.N, N one more than the highest candidate of base already tagged."""
    n = max((n for b, n, _ in candidates(tags, prefix) if b == base), default=0)
    return f"{base}-rc.{n + 1}"


def next_version(release_type, current, tags, prefix, rc_bump="patch"):
    """The new version of one extension for patch, minor, major or rc."""
    if release_type in REAL_TYPES:
        return bump(current, release_type)
    if release_type == "rc":
        base = bump(current, rc_bump)
        if prefix + base in tags:
            raise Refusal(f"{prefix}{base} is already released: a candidate must lead to a new version")
        return next_candidate(base, tags, prefix)
    raise Refusal(f"next_version does not handle '{release_type}'")


def final_version(ext_id, current, tags_on_candidate_commit, all_tags):
    """The real version an extension's candidate on the candidate commit leads to."""
    prefix = f"{ext_id}-v"
    cur = parse_real(current)
    mine = [c for c in candidates(tags_on_candidate_commit, prefix) if parse_real(c[0]) > cur]
    if not mine:
        raise Refusal(
            f"{ext_id} changed since the last release but has no candidate in the latest "
            "candidate run: cut a new candidate (release_type rc) and test it on staging first"
        )
    base, _, _ = max(mine, key=lambda c: (parse_real(c[0]), c[1]))
    if prefix + base in all_tags:
        raise Refusal(f"{prefix}{base} is already released")
    return base


def last_unified(tags):
    finals = [parse_real(t[1:]) for t in tags if t.startswith("v") and REAL_RE.match(t[1:])]
    return ".".join(str(p) for p in max(finals)) if finals else None


def unified_tag(release_type, tags, rc_bump="patch", tags_on_candidate_commit=()):
    """The tag of the one GitHub release that carries every extension's zip.

    patch/minor/major: as the workflow always did, the last vX.Y.Z bumped (v1.0.0 if
    none). Candidate tags (vX.Y.Z-rc.N) are never the "last" release.
    """
    last = last_unified(tags)
    if release_type in REAL_TYPES:
        return "v1.0.0" if last is None else "v" + bump(last, release_type)
    if release_type == "rc":
        base = "1.0.0" if last is None else bump(last, rc_bump)
        return "v" + next_candidate(base, tags, "v")
    if release_type == "final":
        last_t = parse_real(last) if last else (0, 0, 0)
        mine = [c for c in candidates(tags_on_candidate_commit, "v") if parse_real(c[0]) > last_t]
        if mine:
            return "v" + max(mine, key=lambda c: (parse_real(c[0]), c[1]))[0]
        return "v1.0.0" if last is None else "v" + bump(last, rc_bump)
    raise Refusal(f"unknown release type '{release_type}'")


def manifest_without_version(text):
    data = json.loads(text)
    data.pop("version", None)
    return data


# --- git ---------------------------------------------------------------------


def git(*args):
    return subprocess.run(("git",) + args, check=True, capture_output=True, text=True).stdout


def all_tags():
    return set(git("tag", "-l").split())


def tags_at(commit):
    return set(git("tag", "--points-at", commit).split())


def head_version(ext_id):
    """The version in an extension's manifest.json at HEAD, or None."""
    try:
        return json.loads(git("show", f"HEAD:{EXTENSIONS_DIR}/{ext_id}/manifest.json")).get("version")
    except (subprocess.CalledProcessError, json.JSONDecodeError):
        return None


def latest_candidate_commit():
    """The commit of the newest candidate tag that is still open.

    Open: the version it leads to is above the extension's version on HEAD (a final
    sets the manifest to that version, which closes the series). Newest: by tag date,
    which has one-second resolution; within a second, the higher version (rc.2 after
    rc.1).
    """
    refs = git(
        "for-each-ref",
        "--format=%(refname:short) %(creatordate:unix) %(objectname) %(*objectname)", "refs/tags",
    )
    newest = None
    for line in refs.splitlines():
        tag, date, obj, *peeled = line.split()
        ext_id, sep, version = tag.rpartition("-v")
        m = CANDIDATE_RE.match(version) if sep else None
        if not m:
            continue
        current = head_version(ext_id)
        if current is None or not REAL_RE.match(current):
            continue
        if parse_real(m.group(1)) > parse_real(current):
            key = (int(date), parse_real(m.group(1)), int(m.group(2)))
            if newest is None or key > newest[0]:
                newest = (key, peeled[0] if peeled else obj)
    if newest is None:
        raise Refusal("no open release candidate: cut one (release_type rc) and test it on staging first")
    return newest[1]


def check_final(ext_ids, commit):
    """Refuse unless extensions/ at HEAD is the candidate commit's, versions aside."""
    allowed = {f"{EXTENSIONS_DIR}/{e}/manifest.json" for e in ext_ids}
    changed = git("diff", "--name-only", commit, "HEAD", "--", EXTENSIONS_DIR).split()
    differs = []
    for path in changed:
        if path in allowed:
            then = manifest_without_version(git("show", f"{commit}:{path}"))
            now = manifest_without_version(git("show", f"HEAD:{path}"))
            if then == now:
                continue
        differs.append(path)
    if differs:
        shown = "\n  ".join(differs[:20]) + ("\n  ..." if len(differs) > 20 else "")
        raise Refusal(
            f"main changed since the latest candidate ({commit[:7]}), so the final would not be "
            f"the code tested on staging:\n  {shown}\n"
            "Cut a new candidate (release_type rc) and test it on staging first."
        )


# --- command line ------------------------------------------------------------


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    p = sub.add_parser("next", help="the new version of one extension")
    p.add_argument("--type", required=True, choices=TYPES)
    p.add_argument("--ext-id", required=True)
    p.add_argument("--current", required=True)
    p.add_argument("--rc-bump", default="patch", choices=REAL_TYPES)

    p = sub.add_parser("unified", help="the tag of the unified GitHub release")
    p.add_argument("--type", required=True, choices=TYPES)
    p.add_argument("--rc-bump", default="patch", choices=REAL_TYPES)
    p.add_argument("--commit", default="", help="final only: the candidate commit")

    p = sub.add_parser("check-final", help="refuse a final whose code is not the candidate's")
    p.add_argument("ext_ids", nargs="+")

    args = parser.parse_args(argv)
    try:
        if args.command == "next":
            if args.type == "final":
                commit = latest_candidate_commit()
                print(final_version(args.ext_id, args.current, tags_at(commit), all_tags()))
            else:
                print(next_version(args.type, args.current, all_tags(), f"{args.ext_id}-v", args.rc_bump))
        elif args.command == "unified":
            on_commit = tags_at(args.commit) if args.commit else ()
            print(unified_tag(args.type, all_tags(), args.rc_bump, on_commit))
        elif args.command == "check-final":
            commit = latest_candidate_commit()
            check_final(args.ext_ids, commit)
            print(commit)
    except Refusal as refusal:
        print(f"::error::{refusal}".replace("\n", "%0A"), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
