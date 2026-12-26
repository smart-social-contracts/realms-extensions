"""Tests for .github/scripts/declared_operations.py: each extension's page calls only what its manifest declares."""

import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import declared_operations as do  # noqa: E402

EXTENSIONS = os.path.join(os.path.dirname(__file__), "..", "..", "..", "extensions")


def extension(tmp_path, ext_id, operations, source):
    ext_dir = tmp_path / ext_id
    (ext_dir / "frontend-rt" / "src").mkdir(parents=True)
    (ext_dir / "manifest.json").write_text(json.dumps({"name": ext_id, "operations": operations}))
    (ext_dir / "frontend-rt" / "src" / "Page.svelte").write_text(source)
    return tmp_path


def test_every_extension_of_this_repository_calls_only_what_it_declares():
    assert do.check(EXTENSIONS) == []


def test_no_extension_of_this_repository_tracks_a_build():
    assert do.tracked_builds(EXTENSIONS) == []


def test_a_tracked_file_in_a_dist_folder_is_named():
    tracked = ["vault/frontend-rt/dist/index.js", "vault/frontend-rt/src/Vault.svelte", "voting/frontend/dist/a.css",
               "llm_chat/README.md", "dist_tools/manifest.json"]
    assert do.tracked_builds("unused", tracked) == ["vault/frontend-rt/dist/index.js", "voting/frontend/dist/a.css"]


def test_a_tracked_build_fails_the_check(tmp_path, monkeypatch, capsys):
    monkeypatch.setattr(do, "tracked_builds", lambda root: ["vault/frontend-rt/dist/index.js"])
    assert do.main(["declared_operations.py", str(tmp_path)]) == 1
    assert "vault/frontend-rt/dist/index.js: a build is tracked" in capsys.readouterr().out


def test_an_operation_called_by_name_must_be_declared(tmp_path):
    root = extension(tmp_path, "board", ["proposal_list"],
                     "await ctx.read('proposal_list');\nawait ctx.backend.run('transfer_create', {});")
    assert do.check(root) == ["board: frontend-rt/src/Page.svelte calls transfer_create, which its manifest does "
                              "not declare"]


def test_the_operations_a_host_helper_calls_must_be_declared(tmp_path):
    root = extension(tmp_path, "docs", ["crypto_public_key"],
                     "await ctx.crypto?.decryptScope?.(scope, text);\nctx.notifications.load();")
    assert do.check(root) == [
        f"docs: frontend-rt/src/Page.svelte calls {op}, which its manifest does not declare"
        for op in ("crypto_derive_key", "crypto_envelope", "notification_list")
    ]


def test_an_extension_calls_no_other_extension_s_backend(tmp_path):
    root = extension(tmp_path, "dash", [],
                     "ctx.backend.extension_sync_call('realm_settings', 'get_realm_stage', '{}');\n"
                     "ctx.backend.extension_sync_call('dash', 'health', '{}');")
    assert do.check(root) == ["dash: frontend-rt/src/Page.svelte calls realm_settings's backend; an extension calls "
                              "only its own"]


def test_tests_are_not_read(tmp_path):
    root = extension(tmp_path, "board", [], "")
    (root / "board" / "frontend-rt" / "src" / "Page.test.ts").write_text("read('anything')")
    assert do.check(root) == []
