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


@patch("api.src.users.deleteTransaction")
def test_delete_transaction_success(mock_delete_transaction, client):
    # Simula la risposta della funzione
    mock_response = Response(
        response=json.dumps({"message": "Transazione eliminata con successo"}),
        status=200,
        mimetype="application/json",
    )
    mock_delete_transaction.return_value = mock_response

    user_id = "test_user"
    portfolio_id = "test_portfolio"
    transaction_id = "test_tx"

    # Simula richiesta DELETE
    response = client.delete(
        f"/api/users/{user_id}/portfolios/{portfolio_id}/transactions/{transaction_id}"
    )

    print("RESPONSE DATA:", response.data)
    print("STATUS CODE:", response.status_code)

    assert response.status_code == 200
    response_data = json.loads(response.data)
    assert response_data["message"] == "Transazione eliminata con successo"
