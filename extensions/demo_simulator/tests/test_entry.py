"""demo_simulator's backend with the realm's replies stubbed: an import the realm puts to a vote adds nobody, is said to
be proposed, and stops the schedule. The realm runs the same code in its sandbox (realms-gos
tests/ggg/test_demo_simulator.py)."""

import pathlib
import unittest

ENTRY = pathlib.Path(__file__).resolve().parents[1] / "backend" / "entry.py"
FILED = {"ok": True, "proposal": "P-4", "requires_vote": True}


class Realm:
    """The realm's replies to the operations the backend calls, and the operations it was asked for."""

    def __init__(self, user_import, scheduled=True):
        self.user_import, self.scheduled, self.calls = user_import, scheduled, []

    def __call__(self, operation, **args):
        self.calls.append(operation)
        if operation == "quarter_directory":
            return {"ok": True, "quarters": [{"id": "aaaaa-aa", "population": 3}]}
        if operation == "scale_status":
            return {"ok": True, "capacity": 10}
        if operation == "task_list":
            schedules = [{"repeat_every": 5}] if self.scheduled else []
            return {"ok": True, "tasks": [{"name": "demo_simulator", "schedules": schedules}], "next": None}
        if operation == "user_import":
            return self.user_import
        return {"ok": True}


def backend(realm):
    """The backend's functions, with ``rpc`` the realm's, as the sandbox gives it."""
    names = {"rpc": realm}
    exec(compile(ENTRY.read_text(), str(ENTRY), "exec"), names)
    return names


class ImportsTheRealmPutsToAVote(unittest.TestCase):
    def test_a_batch_adds_nobody_says_it_is_proposed_and_stops_the_schedule(self):
        realm = Realm(FILED)
        out = backend(realm)["run_batch"](batch_size=5)
        self.assertEqual((out["success"], out["status"], out["proposal"], out["added"]), (False, "proposed", "P-4", 0))
        self.assertIn("P-4", out["error"])
        self.assertTrue(out["stopped"])
        self.assertEqual(realm.calls.count("user_import"), 1)
        self.assertIn("task_cancel", realm.calls)

    def test_import_members_adds_nobody_and_says_it_is_proposed(self):
        realm = Realm(FILED, scheduled=False)
        out = backend(realm)["import_members"](users=[{"user": "aaaaa-aa", "nickname": "Ada"}])
        self.assertEqual((out["success"], out["status"], out["proposal"], out["added"]), (False, "proposed", "P-4", 0))
        self.assertNotIn("task_cancel", realm.calls)

    def test_an_import_the_realm_runs_adds_the_members_as_before(self):
        realm = Realm({"ok": True, "added": 5})
        out = backend(realm)["run_batch"](batch_size=5)
        self.assertEqual((out["success"], out["status"], out["added"], out["population"]), (True, "ok", 5, 8))
        self.assertNotIn("task_cancel", realm.calls)


class TheShortestInterval(unittest.TestCase):
    def test_a_schedule_runs_every_five_seconds_or_more(self):
        realm, asked = Realm({"ok": True}), []
        names = backend(lambda operation, **args: asked.append((operation, args)) or realm(operation, **args))
        for given, every in ((1, 5), (4, 5), (5, 5), (60, 60)):
            for change in (lambda **config: names["toggle"](enabled=True, **config), names["update_config"]):
                change(interval_seconds=given)
                self.assertEqual(asked[-1], ("task_add_schedule", {"task": "demo_simulator", "repeat_every": every}))

    def test_the_page_names_the_same_minimum(self):
        shortest = backend(Realm({"ok": True}))["get_status"]()["interval_min"]
        page = (ENTRY.parents[1] / "frontend-rt" / "src" / "DemoSimulator.svelte").read_text()
        self.assertEqual(shortest, 5)
        self.assertIn("Minimum %d seconds." % shortest, page)
        self.assertIn("min={status?.interval_min ?? %d}" % shortest, page)


if __name__ == "__main__":
    unittest.main()
