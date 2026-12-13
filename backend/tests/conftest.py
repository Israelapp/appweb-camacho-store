import os
import sys

import pytest
from werkzeug.security import generate_password_hash

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

PASSWORD = "clave-de-prueba-123"


@pytest.fixture()
def app(monkeypatch):
    # Evita que importar app.py toque la base de datos real de desarrollo.
    monkeypatch.setenv("DATABASE_URL", "sqlite://")
    from app import create_app
    from config import Config
    from services.limitador import reiniciar

    class TestConfig(Config):
        SQLALCHEMY_DATABASE_URI = "sqlite://"
        SECRET_KEY = "test-secret-" + "x" * 40
        ADMIN_PASSWORD_HASH = generate_password_hash(PASSWORD)
        TESTING = True

    reiniciar()
    app = create_app(TestConfig)
    yield app


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def admin(client):
    r = client.post("/api/auth/login", json={"password": PASSWORD})
    assert r.status_code == 200
    return client
