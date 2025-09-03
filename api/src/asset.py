from flask import request, jsonify, Blueprint
from yFinanceUtils import (
    getValueFromYahoo,
    getRealValueMultipleAsset,
    getTopAssetLive,
)

asset_bp = Blueprint("asset", __name__, url_prefix="/api/asset")


@asset_bp.route("/<nomeAsset>", methods=["GET"])
def get_asset_values(nomeAsset):
    """
    Recupera i valori finanziari di un asset da Yahoo Finance.

    - Riceve il simbolo dell'asset tramite parametro dinamico nell'URL.
    - Utilizza la funzione getValueFromYahoo per ottenere dati di mercato
    (close, high, low, open, volume).
    - Formatta i valori monetari con il simbolo "$" e due decimali.
    - Restituisce i dati formattati in JSON.

    **Esempio di richiesta:**
    GET /api/asset/BTC

    **Risposte possibili:**
    - 200 OK: Ritorna i valori dell'asset formattati.
    - 404 Not Found:
    Se non si trovano dati per l'asset richiesto.
    - 500 Internal Server Error: Se si verifica un errore imprevisto nel server.

    **Parametri della richiesta (URL):**
    - nomeAsset (string): Il simbolo dell'asset da cercare (es. "BTC", "ETH").

    **Risposta (JSON):**
    - close (string): Prezzo di chiusura, es. "$123.45".
    - high (string): Prezzo massimo, es. "$130.00".
    - low (string): Prezzo minimo, es. "$120.00".
    - open (string): Prezzo di apertura, es. "$125.00".
    - volume (int): Volume di scambi.
    - error (string): Messaggio di errore, se presente
    """
    try:
        nomeAsset = nomeAsset.upper()
        if not nomeAsset:
            return jsonify({"error": "Parametro 'nomeAsset' mancante"}), 400

        result = getValueFromYahoo(nomeAsset)
        if not result:
            return (
                jsonify({"error": f"Nessun dato trovato per {nomeAsset}"}),
                404,
            )

        close, high, low, open_, volume = result

        def format_currency(value):
            return f"${value:.2f}"

        return jsonify(
            {
                "close": format_currency(close),
                "high": format_currency(high),
                "low": format_currency(low),
                "open": format_currency(open_),
                "volume": int(volume),
            }
        )
    except Exception as e:
        return (
            jsonify({"error": "Errore interno al server", "details": str(e)}),
            500,
        )


@asset_bp.route("/getRealValueMultipleAsset", methods=["POST"])
def get_real_value_multiple_asset():
    """
    Recupera i valori finanziari di un asset da Yahoo Finance.

    - Riceve il simbolo dell'asset tramite parametro dinamico nell'URL.
    - Utilizza la funzione getValueFromYahoo per ottenere dati di mercato
    (close, high, low, open, volume).
    - Formatta i valori monetari con il simbolo "$" e due decimali.
    - Restituisce i dati formattati in JSON.

    **Esempio di richiesta:**
    GET /api/asset/BTC

    **Risposte possibili:**
    - 200 OK: Ritorna i valori dell'asset formattati.
    - 404 Not Found: Se non si trovano dati per l'asset richiesto.
    - 500 Internal Server Error: Se si verifica un errore imprevisto nel server.

    **Parametri della richiesta (URL):**
    - nomeAsset (string): Il simbolo dell'asset da cercare (es. "BTC", "ETH").

    **Risposta (JSON):**
    - close (string): Prezzo di chiusura, es. "$123.45".
    - high (string): Prezzo massimo, es. "$130.00".
    - low (string): Prezzo minimo, es. "$120.00".
    - open (string): Prezzo di apertura, es. "$125.00".
    - volume (int): Volume di scambi.
    - error (string): Messaggio di errore, se presente
    """
    try:
        data = request.get_json()
        if not data or "assets" not in data:
            return (
                jsonify(
                    {
                        "error": "Richiesta non valida. Fornire una lista 'assets'."
                    }
                ),
                400,
            )

        assets = data["assets"]
        if not isinstance(assets, list) or not all(
            isinstance(x, str) for x in assets
        ):
            return (
                jsonify(
                    {
                        "error": "Il campo 'assets' deve essere una lista di stringhe."
                    }
                ),
                400,
            )

        result = getRealValueMultipleAsset(assets)
        return jsonify(result)

    except Exception as e:
        return (
            jsonify({"error": "Errore interno al server", "details": str(e)}),
            500,
        )


@asset_bp.route("/top-assets", methods=["GET"])
def get_top_assets_live():
    try:
        data = getTopAssetLive()
        return jsonify(data), 200
    except Exception as e:
        return (
            jsonify({"error": "Errore nel recupero dati", "details": str(e)}),
            500,
        )
