"""Backend entry point for Kitchen Assistant (Flask).

This module only performs application initialization:
- Loads environment variables from .env
- Creates Flask app
- Configures CORS
- Registers blueprints

No business logic should live here.
"""

from __future__ import annotations

import os

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

from routes.recipes import recipes_bp


def create_app() -> Flask:
    """Create and configure the Flask application.

    Returns:
        Configured Flask app instance.
    """

    load_dotenv()
    for key, value in os.environ.items():
        print(f"{key}: {value}")

    app = Flask(__name__)

    # Frontend dev server usually runs on port 5173.
    CORS(
        app,
        resources={r"/api/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173"]}},
    )

    app.register_blueprint(recipes_bp)

    return app


if __name__ == "__main__":
    flask_port = int(os.getenv("FLASK_PORT", "5000"))
    app = create_app()
    app.run(host="0.0.0.0", port=flask_port, debug=os.getenv("FLASK_ENV") == "development")
