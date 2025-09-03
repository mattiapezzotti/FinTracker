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


@patch("api.src.users.createRealTransactionDocument")  
def test_add_transaction_success(mock_create_transaction, client):
    mock_response = Response(
        response=json.dumps({"message": "Transazione aggiunta con successo!"}),
        status=200,
        mimetype="application/json",
    )

    mock_create_transaction.return_value = mock_response

    user_id = "test_user"
    portfolio_id = "test_portfolio"

    data = {"asset": "BTC", "value": 1500, "timestamp": "2025-04-07T12:00:00Z"}

    response = client.post(
        f"/api/users/{user_id}/portfolios/{portfolio_id}/transactions",
        data=json.dumps(data),
        content_type="application/json",
    )

    print("RESPONSE DATA:", response.data)
    print("STATUS CODE:", response.status_code)

    assert response.status_code == 200
    response_data = json.loads(response.data)
    assert response_data["message"] == "Transazione aggiunta con successo!"
    
    # Verifico che la funzione corretta sia stata chiamata
    mock_create_transaction.assert_called_once()


@patch("api.src.users.createRealTransactionDocument")
def test_add_transaction_missing_fields(mock_create_transaction, client):
    """Test per transazione con campi mancanti"""
    mock_response = Response(
        response=json.dumps({"error": "Dati mancanti o non validi"}),
        status=400,
        mimetype="application/json",
    )

    mock_create_transaction.return_value = mock_response

    user_id = "test_user"
    portfolio_id = "test_portfolio"

    data = {"asset": "BTC", "value": 1500}

    response = client.post(
        f"/api/users/{user_id}/portfolios/{portfolio_id}/transactions",
        data=json.dumps(data),
        content_type="application/json",
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "error" in response_data


@patch("api.src.users.createRealTransactionDocument")
def test_add_transaction_invalid_data(mock_create_transaction, client):
    """Test per transazione con dati non validi"""
    mock_response = Response(
        response=json.dumps({"error": "Valore della transazione non valido"}),
        status=400,
        mimetype="application/json",
    )

    mock_create_transaction.return_value = mock_response
 
    user_id = "test_user"
    portfolio_id = "test_portfolio"

    # Valore negativo non valido
    data = {"asset": "BTC", "value": -1500, "timestamp": "2025-04-07T12:00:00Z"}

    response = client.post(
        f"/api/users/{user_id}/portfolios/{portfolio_id}/transactions",
        data=json.dumps(data),
        content_type="application/json",
    )

    assert response.status_code == 400
    response_data = json.loads(response.data)
    assert "error" in response_data
