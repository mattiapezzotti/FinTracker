from flask import request, current_app as app, Blueprint, jsonify
from firebaseUtils import (
    getUserDocument,
    getPortfolioDocument,
    createPortfolioDocument,
    getUsers,
    createRealTransactionDocument,
    getAllTransactions,
    filterTransactions,
    changePortfolioVisibility,
    deletePortfolioDocument,
    get_uid_from_token,
    deleteTransaction
)
import uuid

users_bp = Blueprint("users", __name__, url_prefix="/api/users")


@users_bp.route("/<user_id>/portfolios/", methods=["GET", "POST"])
def portfolios(user_id):

    if request.method == "GET":
        response = getUserDocument(user_id)
        return response

    if request.method == "POST":
        data = request.get_json()
        shareID = uuid.uuid4()

        newPortfolio = {
            "name": data.get("name"),
            "isVisible": False,
            "shareID": str(shareID),
        }

        response = createPortfolioDocument(user_id, newPortfolio)
        return response


@users_bp.route("/<user_id>", methods=["GET"])
def user(user_id):
    if request.method == "GET":
        jsonFile = getUserDocument(user_id)
        return jsonFile


@users_bp.route("/", methods=["GET", "POST"])
def users():
    if request.method == "GET":
        jsonFile = getUsers()
        return jsonFile


# endpoint per ottenere tutte le transazioni
@users_bp.route("/<user_id>/transazioni", methods=["GET"])
def get_all_transactions(user_id):
    """
    Ottiene tutte le transazioni di tutti i portafogli dell'utente.
    Supporta i seguenti parametri di query per il filtraggio:
    - portfolioId: ID del portafoglio
    - asset: tipo di asset (es. BTC, ETH)
    - dateFrom: data di inizio formato YYYY-MM-DD
    - dateTo: data di fine formato YYYY-MM-DD
    - valueMin: valore minimo
    - valueMax: valore massimo

    Restituisce un array di transazioni ordinate per data (più recenti prima).
    """
    # Controllo se ci sono filtri nella query string
    if any(request.args):
        filters = {
            "portfolioId": request.args.get("portfolioId"),
            "asset": request.args.get("asset"),
            "dateFrom": request.args.get("dateFrom"),
            "dateTo": request.args.get("dateTo"),
            "valueMin": request.args.get("valueMin"),
            "valueMax": request.args.get("valueMax"),
        }
        return filterTransactions(user_id, filters)
    else:
        return getAllTransactions(user_id)


@users_bp.route(
    "/<user_id>/portfolios/<portfolio_id>/transactions", methods=["POST"]
)
def add_transaction(user_id, portfolio_id):
    data = request.get_json()
    transaction_data = {
        "value": data.get("value"),
        "asset": data.get("asset"),
        "timestamp": data.get("timestamp"),
    }
    # res = createRealTransactionDocument(user_id, portfolio_id, transaction_data)
    res = createRealTransactionDocument(
        user_id, portfolio_id, transaction_data
    )

    return res


@users_bp.route(
    "/<user_id>/portfolios/<portfolio_id>/transactions/<transaction_id>",
    methods=["DELETE"]
)
def remove_transaction(user_id, portfolio_id, transaction_id):
    return deleteTransaction(user_id, portfolio_id, transaction_id)


# endpoint per eliminare un portafoglio
@users_bp.route(
    "/<user_id>/portfolios/<portfolio_id>", methods=["GET", "DELETE", "PATCH"]
)
def portfolio(user_id, portfolio_id):
    if request.method == "GET":
        response = getPortfolioDocument(user_id, portfolio_id)
        return response

    if request.method == "PATCH":
        data = request.get_json()
        isPublic = data.get("visibility")
        response = changePortfolioVisibility(user_id, portfolio_id, isPublic)
        return response

    if request.method == "DELETE":
        # Verifico che l'utente richieda l'eliminazione solo dei propri portafogli (sicurezza)
        auth_header = request.headers.get("Authorization")

        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            try:
                decoded_uid = get_uid_from_token(token)
                if decoded_uid != user_id:
                    return (
                        jsonify(
                            {
                                "error": "Non hai il permesso di eliminare questo portafoglio"
                            }
                        ),
                        403,
                    )
            except Exception as e:
                return jsonify({"error": str(e)}), 401
        else:
            return jsonify({"error": "Autenticazione richiesta"}), 401

        # Elimino il portafoglio
        return deletePortfolioDocument(user_id, portfolio_id)


if __name__ == "__main__":
    app.run(debug=True)
