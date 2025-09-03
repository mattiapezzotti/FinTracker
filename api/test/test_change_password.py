import pytest
import json
import sys
from unittest.mock import MagicMock, patch
from flask import Flask, Response

sys.modules["firebaseUtils"] = MagicMock()

from api.src.auth import auth_bp


@pytest.fixture
def app():
    app = Flask(__name__)
    app.register_blueprint(auth_bp)
    return app


@pytest.fixture
def client(app):
    return app.test_client()


@patch("api.src.auth.get_uid_from_token")
@patch("api.src.auth.changeUserPassword")
def test_change_password_success(mock_change_password, mock_get_uid, client):
    # Mock della risposta di successo
    mock_get_uid.return_value = "test_user"
    mock_change_password.return_value = (
        json.dumps({"message": "Password aggiornata con successo"}),
        200,
    )

    # Preparazione della richiesta
    headers = {"Authorization": "Bearer fake_token"}
    data = {"newPassword": "NewPassword123"}

    # Esecuzione della richiesta
    response = client.post(
        "/api/auth/change-password",
        headers=headers,
        json=data,
    )

    # Verifica dei risultati
    assert response.status_code == 200
    response_data = json.loads(response.data)
    assert response_data["message"] == "Password aggiornata con successo"

    # Verifico che le funzioni mock siano state chiamate correttamente
    mock_get_uid.assert_called_once_with("fake_token")
    mock_change_password.assert_called_once_with("test_user", "NewPassword123")


def test_change_password_no_auth(client):
    # Richiesta senza token di autenticazione
    data = {"newPassword": "NewPassword123"}
    response = client.post("/api/auth/change-password", json=data)

    # Verifico che la risposta sia un errore di autenticazione
    assert response.status_code == 401
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert "Autenticazione richiesta" in response_data["error"]


@patch("api.src.auth.get_uid_from_token")
def test_change_password_missing_new_password(mock_get_uid, client):
    # Mock per il token
    mock_get_uid.return_value = "test_user"

    # Richiesta senza la nuova password
    headers = {"Authorization": "Bearer fake_token"}
    data = {"currentPassword": "OldPassword123"}
    response = client.post("/api/auth/change-password", headers=headers, json=data)

    # Verifico che la risposta sia un errore
    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert "La nuova password è obbligatoria" in response_data["error"]


@patch("api.src.auth.get_uid_from_token")
def test_change_password_weak_password(mock_get_uid, client):
    # Mock per il token
    mock_get_uid.return_value = "test_user"

    # Test con password troppo corta
    headers = {"Authorization": "Bearer fake_token"}
    data = {"newPassword": "Abc1"}
    response = client.post("/api/auth/change-password", headers=headers, json=data)

    # Verifico che la risposta sia un errore
    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "password" in response_data
    assert (
        "La password deve essere lunga almeno 6 caratteri" in response_data["password"]
    )

    # Test senza lettere maiuscole
    data = {"newPassword": "password123"}
    response = client.post("/api/auth/change-password", headers=headers, json=data)
    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "password" in response_data
    assert (
        "La password deve contenere almeno una lettera maiuscola"
        in response_data["password"]
    )

    # Test senza lettere minuscole
    data = {"newPassword": "PASSWORD123"}
    response = client.post("/api/auth/change-password", headers=headers, json=data)
    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "password" in response_data
    assert (
        "La password deve contenere almeno una lettera minuscola"
        in response_data["password"]
    )

    # Test senza numeri
    data = {"newPassword": "PasswordABC"}
    response = client.post("/api/auth/change-password", headers=headers, json=data)
    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "password" in response_data
    assert "La password deve contenere almeno un numero" in response_data["password"]
