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
    return app


@pytest.fixture
def client(app):
    return app.test_client()


# Test per email valida
@patch("api.src.auth.validate_email")
@patch("api.src.auth.sendPasswordResetEmail")
def test_forgot_password_valid_email(mock_send_reset, mock_validate_email, client):
    # Configuro il mock per validate_email
    mock_validate_email.return_value = {
        "email": "test@example.com"
    }  # Simula risultato validazione

    # Configuro il mock per sendPasswordResetEmail
    mock_send_reset.return_value = (
        json.dumps({"message": "Email di reset password inviata con successo"}),
        200,
    )

    data = {"email": "test@example.com"}

    response = client.post(
        "/api/auth/forgot-password",
        data=json.dumps(data),
        content_type="application/json",
    )

    assert response.status_code == 200
    response_data = json.loads(response.data)
    assert "message" in response_data
    assert response_data["message"] == "Email di reset password inviata con successo"


@patch("email_validator.validate_email")
def test_forgot_password_invalid_email(mock_validate_email, client):
    mock_validate_email.side_effect = EmailNotValidError("Email non valida", "")

    data = {"email": "invalid-email"}

    response = client.post(
        "/api/auth/forgot-password",
        data=json.dumps(data),
        content_type="application/json",
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert response_data["error"] == "Email non valida"


def test_forgot_password_missing_email(client):
    data = {}

    response = client.post(
        "/api/auth/forgot-password",
        data=json.dumps(data),
        content_type="application/json",
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert response_data["error"] == "L'email è obbligatoria"


# Test per utente non trovato
@patch("api.src.auth.validate_email")
@patch("api.src.auth.sendPasswordResetEmail")
def test_forgot_password_user_not_found(mock_send_reset, mock_validate_email, client):
    # Configuro il mock per validate_email
    mock_validate_email.return_value = {
        "email": "nonexistent@example.com"
    }  # Simula risultato validazione

    # Configuro il mock per sendPasswordResetEmail
    mock_send_reset.return_value = (
        json.dumps({"error": "Nessun account trovato con questa email"}),
        404,
    )

    data = {"email": "nonexistent@example.com"}

    response = client.post(
        "/api/auth/forgot-password",
        data=json.dumps(data),
        content_type="application/json",
    )

    assert response.status_code == 404
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert response_data["error"] == "Nessun account trovato con questa email"


@patch("firebaseUtils.confirmPasswordReset")
def test_reset_password_success(mock_confirm_reset, client):

    data = {"password": "NewPassword123"}

    response = client.post(
        "/api/auth/reset-password",
        data=json.dumps(data),
        content_type="application/json",
    )

    assert response.status_code == 200
    response_data = json.loads(response.data)
    assert "message" in response_data

    assert (
        response_data["message"]
        == "Segui il link ricevuto via email per completare il reset della password"
    )


@patch("firebaseUtils.confirmPasswordReset")
def test_reset_password_weak_password(mock_confirm_reset, client):

    data = {"password": "weak"}

    response = client.post(
        "/api/auth/reset-password",
        data=json.dumps(data),
        content_type="application/json",
    )

    assert response.status_code == 200
    response_data = json.loads(response.data)
    assert "message" in response_data
