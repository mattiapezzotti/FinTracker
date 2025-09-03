import pytest
import json
import sys
from unittest.mock import MagicMock, patch
from flask import Flask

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


@patch("api.src.auth.db")
@patch("api.src.auth.auth.get_user")
@patch("api.src.auth.deleteUserAccount")
@patch("api.src.auth.get_uid_from_token")
def test_delete_account_success(mock_get_uid, mock_delete_account, mock_get_user, mock_db, client):
    # Mock dell'eliminazione account avvenuta con successo
    mock_get_uid.return_value = "test_user"
    
    # Uso una tuple semplice invece di jsonify nel mock
    mock_delete_account.return_value = (
        {"message": "Account eliminato con successo"},
        200,
    )

    # Mock per l'utente (non Google)
    mock_user = MagicMock()
    mock_user.provider_data = []
    mock_get_user.return_value = mock_user

    # Mock per il database
    mock_collection = MagicMock()
    mock_document = MagicMock()
    mock_get = MagicMock()

    mock_db.collection.return_value = mock_collection
    mock_collection.document.return_value = mock_document
    mock_document.get.return_value = mock_get
    mock_get.exists = True
    mock_get.to_dict.return_value = {"email": "test@example.com"}

    # Preparazione della richiesta
    headers = {"Authorization": "Bearer fake_token"}
    data = {"password": "Password123"}

    # Esecuzione della richiesta
    response = client.post(
        "/api/auth/delete-account",
        headers=headers,
        json=data,
    )

    # Verifica dei risultati
    assert response.status_code == 200
    response_data = json.loads(response.data)
    assert response_data["message"] == "Account eliminato con successo"

    # Verifico che le funzioni mock siano state chiamate correttamente
    mock_get_uid.assert_called_once_with("fake_token")
    mock_delete_account.assert_called_once_with("test_user")


def test_delete_account_no_auth(client):
    # Richiesta senza token di autenticazione
    data = {"password": "Password123"}
    response = client.post("/api/auth/delete-account", json=data)

    # Verifico che la risposta sia un errore di autenticazione
    assert response.status_code == 401
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert "Autenticazione richiesta" in response_data["error"]


@patch("api.src.auth.db")
@patch("api.src.auth.auth.get_user")
@patch("api.src.auth.get_uid_from_token")
def test_delete_account_missing_password(mock_get_uid, mock_get_user, mock_db, client):
    # Mock del token
    mock_get_uid.return_value = "test_user"
    
    # Mock per l'utente standard (non Google)
    mock_user = MagicMock()
    mock_user.provider_data = []
    mock_get_user.return_value = mock_user
    
    # Mock per il database
    mock_collection = MagicMock()
    mock_document = MagicMock()
    mock_get = MagicMock()
    
    mock_db.collection.return_value = mock_collection
    mock_collection.document.return_value = mock_document
    mock_document.get.return_value = mock_get
    mock_get.exists = True
    mock_get.to_dict.return_value = {"email": "test@example.com"}

    # Richiesta senza password
    headers = {"Authorization": "Bearer fake_token"}
    data = {}
    response = client.post("/api/auth/delete-account", headers=headers, json=data)

    # Verifico che la risposta sia un errore
    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert "La password è obbligatoria" in response_data["error"]


@patch("api.src.auth.db")
@patch("api.src.auth.deleteUserData")
@patch("api.src.auth.auth.get_user")
@patch("api.src.auth.get_uid_from_token")
def test_delete_account_google_user(mock_get_uid, mock_get_user, mock_delete_data, mock_db, client):
    # Mock del token
    mock_get_uid.return_value = "google_user"
    
    # Creo un mock per l'utente Google
    mock_provider = MagicMock()
    mock_provider.provider_id = "google.com"
    mock_user = MagicMock()
    mock_user.provider_data = [mock_provider]
    mock_get_user.return_value = mock_user
    
    # Mock per il database
    mock_collection = MagicMock()
    mock_document = MagicMock()
    mock_get = MagicMock()
    
    mock_db.collection.return_value = mock_collection
    mock_collection.document.return_value = mock_document
    mock_document.get.return_value = mock_get
    mock_get.exists = True
    mock_get.to_dict.return_value = {"email": "google@example.com"}
    
    # Mock per deleteUserData (chiamata per account Google)
    mock_delete_data.return_value = (
        {"message": "Dati dell'account eliminati con successo"},
        200,
    )
    
    # Richiesta per un account Google
    headers = {"Authorization": "Bearer fake_token"}
    data = {"password": "Password123"}
    
    # Esecuzione della richiesta
    response = client.post("/api/auth/delete-account", headers=headers, json=data)
    
    # Verifico che la risposta sia corretta per account Google (elimina solo i dati)
    assert response.status_code == 200
    response_data = json.loads(response.data)
    assert "message" in response_data
    assert "Dati dell'account eliminati con successo" in response_data["message"]
    
    # Verifico che deleteUserData sia stata chiamata invece di deleteUserAccount
    mock_delete_data.assert_called_once_with("google_user")


@patch("api.src.auth.db")
@patch("api.src.auth.deleteUserAccount")
@patch("api.src.auth.auth.get_user")
@patch("api.src.auth.get_uid_from_token")
def test_delete_account_error(mock_get_uid, mock_get_user, mock_delete_account, mock_db, client):
    # Mock del token
    mock_get_uid.return_value = "test_user"
    
    # Mock per l'utente standard (non Google)
    mock_user = MagicMock()
    mock_user.provider_data = []
    mock_get_user.return_value = mock_user
    
    # Mock per l'errore durante l'eliminazione
    mock_delete_account.side_effect = Exception("Errore durante l'eliminazione")
    
    # Mock per il database
    mock_collection = MagicMock()
    mock_document = MagicMock()
    mock_get = MagicMock()
    
    mock_db.collection.return_value = mock_collection
    mock_collection.document.return_value = mock_document
    mock_document.get.return_value = mock_get
    mock_get.exists = True
    mock_get.to_dict.return_value = {"email": "test@example.com"}
    
    # Preparazione della richiesta
    headers = {"Authorization": "Bearer fake_token"}
    data = {"password": "Password123"}
    
    # Esecuzione della richiesta
    response = client.post("/api/auth/delete-account", headers=headers, json=data)
    
    # Verifico che la risposta sia un errore 500 (come nel codice reale)
    assert response.status_code == 500
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert "Errore nell'eliminazione dell'account" in response_data["error"]


@patch("api.src.auth.db")
@patch("api.src.auth.auth.get_user")
@patch("api.src.auth.get_uid_from_token")
def test_delete_account_user_not_found_in_auth(mock_get_uid, mock_get_user, mock_db, client):
    # Mock del token
    mock_get_uid.return_value = "test_user"
    
    # Simulo UserNotFoundError
    from firebase_admin import auth
    mock_get_user.side_effect = auth.UserNotFoundError("User not found")
    
    # Mock per il database
    mock_collection = MagicMock()
    mock_document = MagicMock()
    mock_get = MagicMock()

    mock_db.collection.return_value = mock_collection
    mock_collection.document.return_value = mock_document
    mock_document.get.return_value = mock_get
    mock_get.exists = True
    mock_get.to_dict.return_value = {"email": "test@example.com"}

    # Preparazione della richiesta
    headers = {"Authorization": "Bearer fake_token"}
    data = {"password": "Password123"}
    
    # Esecuzione della richiesta
    response = client.post("/api/auth/delete-account", headers=headers, json=data)
    
    # Verifico che la risposta indichi utente non trovato
    assert response.status_code == 404
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert "Utente non trovato" in response_data["error"]


@patch("api.src.auth.db")
@patch("api.src.auth.auth.get_user")
@patch("api.src.auth.get_uid_from_token")
def test_delete_account_user_not_found_in_db(mock_get_uid, mock_get_user, mock_db, client):
    # Mock del token
    mock_get_uid.return_value = "test_user"
    
    # Mock per l'utente standard (non Google)
    mock_user = MagicMock()
    mock_user.provider_data = []
    mock_get_user.return_value = mock_user
    
    # Mock per il database (utente non esiste)
    mock_collection = MagicMock()
    mock_document = MagicMock()
    mock_get = MagicMock()
    
    mock_db.collection.return_value = mock_collection
    mock_collection.document.return_value = mock_document
    mock_document.get.return_value = mock_get
    mock_get.exists = False  # Utente non trovato nel database
    
    # Preparazione della richiesta
    headers = {"Authorization": "Bearer fake_token"}
    data = {"password": "Password123"}
    
    # Esecuzione della richiesta
    response = client.post("/api/auth/delete-account", headers=headers, json=data)
     
    # Verifico che la risposta indichi utente non trovato
    assert response.status_code == 404
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert "Utente non trovato" in response_data["error"]
