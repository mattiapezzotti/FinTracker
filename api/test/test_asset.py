import pytest
import json
import sys
import os
from flask import Flask
from unittest.mock import MagicMock

# Mock della funzione getValueFromYahoo
mock_get_value_from_yahoo = MagicMock()
sys.modules["yFinanceUtils"] = MagicMock(getValueFromYahoo=mock_get_value_from_yahoo)

sys.path.insert(
    0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src"))
)

from ..src.asset import asset_bp


@pytest.fixture
def app():
    app = Flask(__name__)
    app.config["TESTING"] = True
    app.register_blueprint(asset_bp)
    return app


@pytest.fixture
def client(app):
    return app.test_client()


class TestAsset:

    def test_get_asset_values_success(self, client):
        mock_get_value_from_yahoo.return_value = (
            150.25,
            152.75,
            149.50,
            151.00,
            1000000,
        )

        response = client.get("/api/asset/AAPL")

        assert response.status_code == 200
        response_data = json.loads(response.data)
        assert response_data.get("close") == "$150.25"
        assert response_data.get("high") == "$152.75"
        assert response_data.get("low") == "$149.50"
        assert response_data.get("open") == "$151.00"
        assert response_data.get("volume") == 1000000

        mock_get_value_from_yahoo.assert_called_once_with("AAPL")

    def test_asset_not_found(self, client):
        mock_get_value_from_yahoo.return_value = None

        response = client.get("/api/asset/ASSET_NON_ESISTENTE")

        assert response.status_code == 404
        response_data = json.loads(response.data)
        assert (
            response_data.get("error") == "Nessun dato trovato per ASSET_NON_ESISTENTE"
        )

    def test_get_real_value_multiple_asset_missing_param(self, client):
        response = client.post(
            "/api/asset/getRealValueMultipleAsset",
            data=json.dumps({}),
            content_type="application/json",
        )

        assert response.status_code == 400
        data = json.loads(response.data)
        assert "error" in data
        assert "Richiesta non valida" in data["error"]

    def test_get_real_value_multiple_asset_invalid_list(self, client):
        # Non stringhe nella lista
        payload = {"assets": ["AAPL", 123]}
        response = client.post(
            "/api/asset/getRealValueMultipleAsset",
            data=json.dumps(payload),
            content_type="application/json",
        )

        assert response.status_code == 400
        data = json.loads(response.data)
        assert "error" in data
        assert "lista di stringhe" in data["error"]

    def test_get_real_value_multiple_asset_bad_request(self, client):
        res = client.post(
            "/api/asset/getRealValueMultipleAsset",
            data=json.dumps({}),
            content_type="application/json",
        )
        assert res.status_code == 400
