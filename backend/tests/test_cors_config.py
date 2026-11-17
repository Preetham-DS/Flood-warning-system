import os
import subprocess
import sys
import unittest
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parents[1]
CONFIG_CHECK = "from app.main import _cors_origins; print('|'.join(_cors_origins))"


class CorsOriginsConfigTests(unittest.TestCase):
    def load_origins(self, configured=None):
        env = os.environ.copy()
        env.pop("CORS_ALLOWED_ORIGINS", None)
        if configured is not None:
            env["CORS_ALLOWED_ORIGINS"] = configured
        return subprocess.run(
            [sys.executable, "-c", CONFIG_CHECK],
            cwd=BACKEND_DIR,
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )

    def test_defaults_include_local_frontend_and_are_explicit(self):
        result = self.load_origins()
        self.assertEqual(result.returncode, 0, result.stderr)
        origins = result.stdout.strip().split("|")
        self.assertEqual(
            origins,
            [
                "http://localhost:8080",
                "http://127.0.0.1:8080",
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:8081",
                "http://127.0.0.1:8081",
            ],
        )

    def test_explicit_origin_is_accepted(self):
        result = self.load_origins("http://127.0.0.1:8081")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip().split("|"), ["http://127.0.0.1:8081"])

    def test_whitespace_padded_wildcard_is_rejected(self):
        result = self.load_origins("http://127.0.0.1:8081,  *  ")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("wildcard '*' is not allowed", result.stderr)


if __name__ == "__main__":
    unittest.main()
