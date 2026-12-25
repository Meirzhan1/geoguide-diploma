"""Check the FastAPI route declaration and its response model."""

import unittest

from src.backend.main import app


class HealthRouteTest(unittest.TestCase):
    def test_health_route(self):
        route = next(route for route in app.routes if getattr(route, "path", None) == "/health")
        self.assertIn("GET", route.methods)
        self.assertEqual(route.endpoint().model_dump(), {"status": "ok"})
        self.assertIn("/health", app.openapi()["paths"])


if __name__ == "__main__":
    unittest.main()
