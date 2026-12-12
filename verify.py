from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
import sys


ROOT = Path(__file__).resolve().parent


def check(*command):
    run(command, check=True, cwd=ROOT)


if __name__ == "__main__":
    for module in sorted((ROOT / "dist").glob("*.mjs")):
        check("node", "--check", module)
    check("node", "tests/experiments.mjs")
    with TemporaryDirectory() as directory:
        results = Path(directory) / "checkpoints.json"
        check("node", "tests/check.mjs", results)
        check(sys.executable, "tests/reference.py", results)
