import pytest
import json
import sys
from unittest.mock import MagicMock, patch
from flask import Flask, Response

sys.modules["firebaseUtils"] = MagicMock()

from api.src.users import users_bp


@pytest.fixture
def app():
    app = Flask(__name__)
    app.register_blueprint(users_bp)
    return app


@pytest.fixture
def client(app):
    return app.test_client()


@patch("api.src.users.get_uid_from_token")
@patch("api.src.users.deletePortfolioDocument")
def test_delete_portfolio_success(mock_delete_portfolio, mock_get_uid, client):
    # Preparazione mock
    mock_get_uid.return_value = "test_user"
    mock_response = Response(
        response=json.dumps({"message": "Portafoglio eliminato con successo"}),
        status=200,
        mimetype="application/json",
    )
    mock_delete_portfolio.return_value = mock_response

    # Esecuzione richiesta
    response = client.delete(
        f"/api/users/test_user/portfolios/test_portfolio",
        headers={"Authorization": "Bearer fake_token"},
    )

    # Verifica risultati
    assert response.status_code == 200
    response_data = json.loads(response.data)
    assert response_data["message"] == "Portafoglio eliminato con successo"
    mock_get_uid.assert_called_once_with("fake_token")
    mock_delete_portfolio.assert_called_once_with("test_user", "test_portfolio")


@patch("api.src.users.get_uid_from_token")
def test_delete_portfolio_unauthorized(mock_get_uid, client):
    # Simulazione di un utente che cerca di eliminare il portafoglio di un altro utente
    mock_get_uid.return_value = "wrong_user"

    response = client.delete(
        f"/api/users/test_user/portfolios/test_portfolio",
        headers={"Authorization": "Bearer fake_token"},
    )

    assert response.status_code == 403
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert "Non hai il permesso" in response_data["error"]


def test_delete_portfolio_no_auth(client):
    # Tentativo di eliminazione senza token di autenticazione
    response = client.delete(f"/api/users/test_user/portfolios/test_portfolio")

    assert response.status_code == 401
    response_data = json.loads(response.data)
    assert "error" in response_data
    assert "Autenticazione richiesta" in response_data["error"]


@patch("api.src.users.get_uid_from_token")
@patch("api.src.users.deletePortfolioDocument")
def test_delete_portfolio_not_found(mock_delete_portfolio, mock_get_uid, client):
    # Simulazione portafoglio non trovato
    mock_get_uid.return_value = "test_user"
    mock_response = Response(
        response=json.dumps({"portfolio": "Portafoglio non trovato"}),
        status=404,
        mimetype="application/json",
    )
    mock_delete_portfolio.return_value = mock_response

    response = client.delete(
        f"/api/users/test_user/portfolios/nonexistent_portfolio",
        headers={"Authorization": "Bearer fake_token"},
    )

    assert response.status_code == 404
    response_data = json.loads(response.data)
    assert "portfolio" in response_data
    assert response_data["portfolio"] == "Portafoglio non trovato"
