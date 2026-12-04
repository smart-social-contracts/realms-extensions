"""Reference implementation of a sandboxable extension backend.

Runs in a subinterpreter, so the importable set is exactly CPython's frozen/builtin modules. The realm calls a
function with the page's arguments as keywords (``extension_call``: ``ctx.callExtension('greet', {name: 'Alice'})``
runs ``greet(name="Alice")``) and returns its result, which must be plain data. An extension that needs ``json``,
``ggg`` or ``core`` cannot spawn and must declare ``"runtime": "in_process"`` instead; there is no fallback that
would run it privileged.
"""


def greet(name: str = "") -> str:
    """A greeting for ``name``: ``greet(name="Alice")`` returns ``"Hello, Alice!"``, and no name ``"Hello, World!"``."""
    return "Hello, %s!" % ((name or "").strip() or "World")
