from flask import Flask, jsonify
from flask_cors import CORS
from flask_swagger_ui import get_swaggerui_blueprint
from firebaseUtils import initializeFirebase
import os
import yaml
from users import users_bp
from asset import asset_bp
from shared import shared_bp

app = Flask(__name__)
cors = CORS(app)
app.config["CORS_HEADERS"] = "Content-Type"
initializeFirebase()

from auth import auth_bp  # noqa: E402

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SWAGGER_URL = "/api/docs"
STATIC_SWAGGER_FILE = os.path.abspath(
    os.path.join(BASE_DIR, "..", "static", "swagger.yaml")
)

SWAGGER_URL = "/api/docs"
API_URL = "http://localhost:5000/api/docs-json"

swagger_ui_blueprint = get_swaggerui_blueprint(SWAGGER_URL, API_URL)
app.register_blueprint(swagger_ui_blueprint, url_prefix=SWAGGER_URL)

app.register_blueprint(auth_bp)

app.register_blueprint(users_bp)

app.register_blueprint(asset_bp)

app.register_blueprint(shared_bp)


@app.route("/api/docs-json")
def getSwaggerJSON():
    with open(STATIC_SWAGGER_FILE, "r") as yaml_file:
        swagger_yaml = yaml.safe_load(yaml_file)
    return jsonify(swagger_yaml)


if __name__ == "__main__":
    app.run(debug=True)
