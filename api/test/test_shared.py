import pytest
import sys
from unittest.mock import patch, MagicMock
from flask import Flask
from api.src.shared import shared_bp

sys.modules["firebaseUtils"] = MagicMock()


@pytest.fixture
def app():
    app = Flask(__name__)
    app.register_blueprint(shared_bp)
    return app


@pytest.fixture
def client(app):
    return app.test_client()


@patch("api.src.shared.getSharedData")
def test_get_shared_data_success(mock_get_shared, client):
    mock_get_shared.return_value = ("mocked get response", 200)
    response = client.get("/api/shared/test_share_id")
    assert response.status_code == 200
    assert b"mocked get response" in response.data
    mock_get_shared.assert_called_once_with("test_share_id")


@patch("api.src.shared.createSharedData")
def test_post_shared_data_success(mock_create_shared, client):
    mock_create_shared.return_value = ("mocked post response", 201)
    payload = {"userID": "user1", "portfolioID": "portfolio1", "shareID": "share1"}
    response = client.post("/api/shared/", json=payload)
    assert response.status_code == 201
    assert b"mocked post response" in response.data
    mock_create_shared.assert_called_once_with(
        {"user": "user1", "portfolio": "portfolio1"}, "share1"
    )


@patch("api.src.shared.createSharedData")
def test_post_shared_data_missing_fields(mock_create_shared, client):
    payload = {"userID": "user1"}
    mock_create_shared.return_value = ("mocked post response", 201)
    response = client.post("/api/shared/", json=payload)
    assert response.status_code == 201
    assert b"mocked post response" in response.data
    mock_create_shared.assert_called_once_with(
        {"user": "user1", "portfolio": None}, None
    )
