#!/usr/bin/env python3
"""Each extension's page calls only the realm operations its manifest declares.

A realm page gives an extension that runs inside it the operations its manifest declares, and refuses the others
(realms-gos src/realm_frontend/src/lib/extension-declared.ts); its backend handle calls only the extension's own
functions. This check reads every ``frontend-rt/src`` and names, for each extension:

- an operation it calls by name (``read('…')``, ``run('…')``, ``ctx.backend.read('…')`` …) that its manifest does not
  declare;
- an operation a host helper calls for it (``ctx.crypto.*``, ``ctx.notifications.*``) that it does not declare;
- a call of another extension's backend (``extension_sync_call('<other>', …)``).

It reads names written out as strings; an operation named at run time (``ctx[kind](…)``) is not seen.

It also names any file git tracks in a ``dist/`` folder of an extension. A page is built from its sources and its
lockfile (``npm ci --ignore-scripts && npm run build``) where it is used: a committed build would be served in place of
the sources wherever a tool takes an existing ``dist/index.js`` as built.

Usage: python3 .github/scripts/declared_operations.py [extensions_dir]
"""

import json
import os
import re
import subprocess
import sys

CALL = re.compile(r"""\b(?:read|run)\s*(?:<[^>]*>)?\(\s*['"]([a-z][a-z0-9_]*)['"]""")
OTHER_BACKEND = re.compile(r"""\bextension_(?:sync|async)_call\(\s*['"]([a-z][a-z0-9_]*)['"]""")

# The operations each host helper calls for the extension (ExtensionRuntimeHost.svelte in realms-gos).
HELPERS = {
    "crypto": {
        "decryptWithEnvelope": ["crypto_public_key", "crypto_derive_key"],
        "encryptForRecipients": ["crypto_public_key"],
        "grantScope": ["crypto_grant"],
        "decryptScope": ["crypto_envelope", "crypto_public_key", "crypto_derive_key"],
    },
    "notifications": {
        "items": ["notification_list"],
        "unreadCount": ["notification_list"],
        "load": ["notification_list"],
        "markAsRead": ["notification_read"],
    },
}

SOURCES = (".ts", ".js", ".svelte")


def helper_pattern(helper, member):
    return re.compile(r"\bctx\s*\??\.\s*" + helper + r"\s*\??\.\s*" + member + r"\b")


def sources(src_dir):
    for dirpath, _, filenames in os.walk(src_dir):
        for name in sorted(filenames):
            if name.endswith(SOURCES) and ".test." not in name:
                yield os.path.join(dirpath, name)


def problems_of(ext_id, ext_dir):
    """What extension ``ext_id`` at ``ext_dir`` calls without declaring it, as sentences."""
    with open(os.path.join(ext_dir, "manifest.json"), encoding="utf-8") as f:
        declared = set(json.load(f).get("operations") or [])
    used, others = {}, set()
    for path in sources(os.path.join(ext_dir, "frontend-rt", "src")):
        with open(path, encoding="utf-8") as f:
            text = f.read()
        where = os.path.relpath(path, ext_dir)
        for match in CALL.finditer(text):
            used.setdefault(match.group(1), where)
        for helper, members in HELPERS.items():
            for member, operations in members.items():
                if helper_pattern(helper, member).search(text):
                    for operation in operations:
                        used.setdefault(operation, where)
        others.update((name, where) for name in OTHER_BACKEND.findall(text) if name != ext_id)
    found = [f"{ext_id}: {where} calls {op}, which its manifest does not declare"
             for op, where in sorted(used.items()) if op not in declared]
    found += [f"{ext_id}: {where} calls {other}'s backend; an extension calls only its own"
              for other, where in sorted(others)]
    return found


def check(extensions_dir):
    found = []
    for ext_id in sorted(os.listdir(extensions_dir)):
        ext_dir = os.path.join(extensions_dir, ext_id)
        if os.path.isfile(os.path.join(ext_dir, "manifest.json")) and os.path.isdir(os.path.join(ext_dir, "frontend-rt", "src")):
            found += problems_of(ext_id, ext_dir)
    return found


def tracked_builds(extensions_dir, tracked=None):
    """The files git tracks under a ``dist/`` folder of the extensions in ``extensions_dir``, as paths from it.
    ``tracked`` is the list ``git ls-files`` gives there; outside a git checkout there is none to name."""
    if tracked is None:
        out = subprocess.run(["git", "-C", extensions_dir, "ls-files", "-z", "--", "."], capture_output=True, text=True)
        tracked = [path for path in out.stdout.split("\0") if path] if out.returncode == 0 else []
    return sorted(path for path in tracked if "dist" in path.split("/")[:-1])


def main(argv):
    root = argv[1] if len(argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "..", "extensions")
    found = check(root) + [
        f"{path}: a build is tracked; a page is built from its sources, and its dist/ is not committed"
        for path in tracked_builds(root)
    ]
    for line in found:
        print(line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
