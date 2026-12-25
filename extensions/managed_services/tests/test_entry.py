"""managed_services' backend with the realm's SDK stubbed: no billing address until the realm names one, and only an
https address is kept or served."""

import json
import pathlib
import sys
import types
import unittest

ENTRY = pathlib.Path(__file__).resolve().parents[1] / "backend" / "entry.py"


class Own:
    """The extension's own entities, in memory."""

    def __init__(self):
        self.rows = []

    def list(self, entity, where=None, limit=None):
        return [r for r in self.rows if all(r.get(k) == v for k, v in (where or {}).items())][:limit]

    def create(self, entity, fields):
        self.rows.append({"id": str(len(self.rows) + 1), **fields})

    def update(self, entity, row_id, fields):
        next(r for r in self.rows if r["id"] == row_id).update(fields)


def backend(stored=None):
    """The backend's functions, with a realm whose config holds ``stored`` as its billing address."""
    ctx = types.SimpleNamespace(own=Own(), realm_info=lambda: {"canister_id": "aaaaa-aa", "version": "0.8.3"})
    if stored is not None:
        ctx.own.create("ManagedServicesConfig", {"key": "billing_service_url", "value": stored})
    sdk = types.ModuleType("ggg_sdk")
    sdk.ctx, sdk.ServiceCallError = ctx, type("ServiceCallError", (Exception,), {})
    sys.modules["ggg_sdk"] = sdk
    names = {}
    exec(compile(ENTRY.read_text(), str(ENTRY), "exec"), names)
    return names


def billing_url(names):
    return json.loads(names["get_config"](""))["data"]["billing_service_url"]


class BillingAddress(unittest.TestCase):
    def test_none_until_the_realm_names_one(self):
        self.assertEqual(billing_url(backend()), "")
        self.assertNotIn("realmsgos.dev", ENTRY.read_text())

    def test_an_https_address_is_kept_and_served(self):
        names = backend()
        out = json.loads(names["set_config"](json.dumps({"billing_service_url": " https://billing.example.org/v1 "})))
        self.assertEqual(out, {"success": True, "data": {"updated": {"billing_service_url":
                                                                     "https://billing.example.org/v1"}}})
        self.assertEqual(billing_url(names), "https://billing.example.org/v1")

    def test_any_other_address_is_refused_and_the_old_one_stays(self):
        names = backend("https://billing.example.org")
        for url in ("http://billing.example.org", "mailto:billing@example.org", "//billing.example.org", "https://",
                    "https://:443/", "https://user@billing.example.org", "https://billing.example.org\\@x.org",
                    "https://billing.example.org/a b", "HTTPS://billing.example.org", "ftp://billing.example.org"):
            with self.subTest(url=url):
                out = json.loads(names["set_config"](json.dumps({"billing_service_url": url})))
                self.assertFalse(out["success"])
                self.assertIn("must be an https URL", out["error"])
        self.assertEqual(billing_url(names), "https://billing.example.org")

    def test_an_address_kept_before_that_is_not_https_is_not_served(self):
        self.assertEqual(billing_url(backend("http://billing.example.org")), "")

    def test_no_address_given_is_still_no_change(self):
        out = json.loads(backend()["set_config"]("{}"))
        self.assertEqual(out, {"success": False, "error": "No valid configuration keys provided"})


if __name__ == "__main__":
    unittest.main()
