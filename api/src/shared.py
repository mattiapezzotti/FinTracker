from flask import request, current_app as app, Blueprint
from firebaseUtils import getSharedData, createSharedData, deleteSharedData

shared_bp = Blueprint("shared", __name__, url_prefix="/api/shared")


@shared_bp.route("/<share_id>", methods=["GET", "DELETE"])
def getSharedDataFromFirebase(share_id):
    if request.method == "GET":
        response = getSharedData(share_id)
        return response

    if request.method == "DELETE":
        response = deleteSharedData(share_id)
        return response


@shared_bp.route("/", methods=["POST"])
def setSharedDataFromFirebase():
    if request.method == "POST":
        data = request.get_json()

        newSharedData = {
            "user": data.get("userID"),
            "portfolio": data.get("portfolioID"),
        }

        sharedID = data.get("shareID")

        response = createSharedData(newSharedData, sharedID)
        return response


if __name__ == "__main__":
    app.run(debug=True)
