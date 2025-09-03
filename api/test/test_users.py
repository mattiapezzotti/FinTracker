import pytest
import json
import os
import sys
from unittest.mock import MagicMock, patch
from flask import Flask
from email_validator import EmailNotValidError

sys.path.insert(
    0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src"))
)

sys.modules["firebaseUtils"] = MagicMock()

from ..src.auth import auth_bp


@pytest.fixture
def app():
    app = Flask(__name__)
    app.register_blueprint(auth_bp)

    mock_db = MagicMock()
    app.config["DB"] = mock_db

    return app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def mock_firestore():
    with patch("google.cloud.firestore.Client") as mock_firestore:
        yield mock_firestore


def test_register_username_with_spaces(client):
    data = {
        "nomeUtente": "Test User",
        "email": "test@gmail.com",
        "password": "Password123",
    }

    response = client.post(
        "/api/auth/register", data=json.dumps(data), content_type="application/json"
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "nomeUtente" in response_data
    assert response_data["nomeUtente"] == "Il nome utente non può contenere spazi"


@patch("email_validator.validate_email")
def test_register_invalid_email(mock_validate_email, client):
    mock_validate_email.side_effect = EmailNotValidError("Email non valida", "")

    data = {
        "nomeUtente": "TestUser",
        "email": "invalid-email",
        "password": "Password123",
    }

    response = client.post(
        "/api/auth/register", data=json.dumps(data), content_type="application/json"
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "email" in response_data
    assert response_data["email"] == "Email non valida"


def test_register_invalid_domain_email(client):
    data = {
        "nomeUtente": "TestUser",
        "email": "test@example.com",
        "password": "Password123",
    }

    with patch("email_validator.validate_email") as mock_validate_email:
        mock_validate_email.side_effect = EmailNotValidError(
            "Email con dominio non valido", ""
        )

        response = client.post(
            "/api/auth/register", data=json.dumps(data), content_type="application/json"
        )

        assert response.status_code == 400
        response_data = json.loads(response.data)
        assert "email" in response_data
        assert "Email non valida" in response_data["email"]


def test_register_short_password(client):
    data = {"nomeUtente": "TestUser", "email": "test@gmail.com", "password": "Abc12"}

    response = client.post(
        "/api/auth/register", data=json.dumps(data), content_type="application/json"
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "password" in response_data
    assert (
        response_data["password"] == "La password deve essere lunga almeno 6 caratteri"
    )


def test_register_password_without_uppercase(client):
    data = {
        "nomeUtente": "TestUser",
        "email": "test@gmail.com",
        "password": "password123",
    }

    response = client.post(
        "/api/auth/register", data=json.dumps(data), content_type="application/json"
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "password" in response_data
    assert (
        response_data["password"]
        == "La password deve contenere almeno una lettera maiuscola"
    )


def test_register_password_without_lowercase(client):
    data = {
        "nomeUtente": "TestUser",
        "email": "test@gmail.com",
        "password": "PASSWORD123",
    }

    response = client.post(
        "/api/auth/register", data=json.dumps(data), content_type="application/json"
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "password" in response_data
    assert (
        response_data["password"]
        == "La password deve contenere almeno una lettera minuscola"
    )


def test_register_password_without_numbers(client):
    data = {
        "nomeUtente": "TestUser",
        "email": "test@gmail.com",
        "password": "PasswordABC",
    }

    response = client.post(
        "/api/auth/register", data=json.dumps(data), content_type="application/json"
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "password" in response_data
    assert response_data["password"] == "La password deve contenere almeno un numero"
