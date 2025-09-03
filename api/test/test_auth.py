import pytest
import json
import sys
import os
from flask import Flask
from unittest.mock import MagicMock

mock_register_user = MagicMock()
mock_login_user_google = MagicMock()
sys.modules["firebaseUtils"] = MagicMock(
    registerUser=mock_register_user, loginUserGoogle=mock_login_user_google
)

sys.path.insert(
    0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src"))
)

from ..src.auth import auth_bp


@pytest.fixture
def app():
    app = Flask(__name__)
    app.config["TESTING"] = True
    app.register_blueprint(auth_bp)
    return app


@pytest.fixture
def client(app):
    return app.test_client()


class TestAuth:

    def test_valid_registration(self, client):
        mock_register_user.return_value = {
            "message": "Utente registrato con successo!"
        }, 201

        data = {
            "nomeUtente": "testuser",
            "email": "testuser@gmail.com",
            "password": "Password123",
        }

        response = client.post(
            "/api/auth/register", data=json.dumps(data), content_type="application/json"
        )

        assert response.status_code == 201
        response_data = json.loads(response.data)
        assert response_data.get("message") == "Utente registrato con successo!"

        mock_register_user.assert_called_once_with(
            "testuser@gmail.com", "testuser", "Password123"
        )

    def test_invalid_email_format(self, client):
        data = {
            "nomeUtente": "testuser",
            "email": "invalidemail",
            "password": "Password123",
        }

        response = client.post(
            "/api/auth/register", data=json.dumps(data), content_type="application/json"
        )

        assert response.status_code == 400
        response_data = json.loads(response.data)
        assert response_data.get("email") == "Email non valida"

    def test_username_with_spaces(self, client):
        data = {
            "nomeUtente": "test user",
            "email": "testuser@gmail.com",
            "password": "Password123",
        }

        response = client.post(
            "/api/auth/register", data=json.dumps(data), content_type="application/json"
        )

        assert response.status_code == 400
        response_data = json.loads(response.data)
        assert (
            response_data.get("nomeUtente") == "Il nome utente non può contenere spazi"
        )

    def test_password_too_short(self, client):
        data = {
            "nomeUtente": "testuser",
            "email": "testuser@gmail.com",
            "password": "Pass1",
        }

        response = client.post(
            "/api/auth/register", data=json.dumps(data), content_type="application/json"
        )

        assert response.status_code == 400
        response_data = json.loads(response.data)
        assert (
            response_data.get("password")
            == "La password deve essere lunga almeno 6 caratteri"
        )

    def test_password_complexity_requirements(self, client):
        test_cases = [
            {
                "password": "password123",
                "error": "La password deve contenere almeno una lettera maiuscola",
            },
            {
                "password": "PASSWORD123",
                "error": "La password deve contenere almeno una lettera minuscola",
            },
            {
                "password": "PasswordTest",
                "error": "La password deve contenere almeno un numero",
            },
        ]

        for case in test_cases:
            data = {
                "nomeUtente": "testuser",
                "email": "testuser@gmail.com",
                "password": case["password"],
            }

            response = client.post(
                "/api/auth/register",
                data=json.dumps(data),
                content_type="application/json",
            )

            assert response.status_code == 400
            response_data = json.loads(response.data)
            assert response_data.get("password") == case["error"]

    def test_google_login(self, client):
        mock_login_user_google.return_value = {
            "message": "Utente loggato con successo!"
        }, 201

        data = {
            "nomeUtente": "googleuser",
            "email": "googleuser@gmail.com",
            "uid": "google123456",
        }

        response = client.post(
            "/api/auth/register", data=json.dumps(data), content_type="application/json"
        )

        assert response.status_code == 201
        response_data = json.loads(response.data)
        assert response_data.get("message") == "Utente loggato con successo!"

        mock_login_user_google.assert_called_once_with(
            "googleuser@gmail.com", "googleuser", "google123456"
        )
