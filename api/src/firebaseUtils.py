from flask import json, jsonify
from firebase_admin import credentials, firestore
import firebase_admin
from google.cloud import firestore as timestamp
from firebase_admin import auth
from yFinanceUtils import getHistoricalData
from datetime import timedelta
from dateutil import parser

userCollectionRef = "Utenti"
sharedCollectionRef = "Shared"
portfolioCollectionRef = "Portafogli"
transazioniCollectionRef = "Transazioni"


def initializeFirebase():
    try:
        firebase_admin.get_app()
    except ValueError:
        # cred = credentials.Certificate("../credentials/firebase_credential_live.json")
        cred = credentials.Certificate(
            "../credentials/firebase_credential_test.json"
        )
        firebase_admin.initialize_app(cred)

    global db
    db = firestore.client()


def getAllSubcollections(doc_ref):
    subcollections_data = {}
    for subcollection in doc_ref.collections():
        subcollection_list = []

        for subdoc in subcollection.stream():
            subdoc_data = subdoc.to_dict()
            subdoc_data["id"] = subdoc.id
            nested_subcollections = getAllSubcollections(subdoc.reference)
            subdoc_data.update(nested_subcollections)
            subcollection_list.append(subdoc_data)

        subcollections_data[subcollection.id] = subcollection_list

    return subcollections_data


def loginUserGoogle(email, username, uid):
    users_ref = db.collection("Utenti")

    if users_ref.where("email", "==", email).limit(1).get():
        return jsonify({"message": "Utente loggato con successo!"}), 201

    newUser = {"username": username, "email": email, "role": "user"}

    createUserDocument(newUser, uid)

    return jsonify({"message": "Utente loggato con successo!"}), 201


def registerUser(email, username, password):
    errors = {}

    users_ref = db.collection(userCollectionRef)
    query = users_ref.where("username", "==", username).limit(1).get()

    if query:
        errors["nomeUtente"] = "Account già esistente con questo nome utente"
        return jsonify(errors), 400

    try:
        user = auth.create_user(
            email=email, password=password, display_name=username
        )
    except auth.EmailAlreadyExistsError:
        errors["email"] = "Un account con questa email esiste già."
        return jsonify(errors), 400
    except Exception:
        errors["generico"] = "Errore nella registrazione"
        return jsonify(errors), 400

    newUser = {
        "username": username,
        "email": email,
        "role": "user",
    }

    createUserDocument(newUser, user.uid)

    return jsonify({"message": "Utente registrato con successo!"}), 201


def get_uid_from_token(id_token):
    decoded_token = auth.verify_id_token(id_token)
    return decoded_token["uid"]


# ==== CHECK ====
def checkUserDocument(user_id):
    user_ref = db.collection(userCollectionRef).document(user_id)
    existing_user = user_ref.get()
    if existing_user.exists:
        return True
    else:
        return False


def checkSharedDocument(share_id):
    shared_ref = db.collection(sharedCollectionRef).document(share_id)
    existing_shared = shared_ref.get()
    if existing_shared.exists:
        return True
    else:
        return False


def checkPortfolioDocument(user_id, portfolio_id):
    portfolio_ref = (
        db.collection(userCollectionRef)
        .document(user_id)
        .collection(portfolioCollectionRef)
        .document(portfolio_id)
    )
    existing_pf = portfolio_ref.get()
    if existing_pf.exists:
        return True
    else:
        return False


# ==== GET ====
def getUsers():
    user_ref = db.collection(userCollectionRef).stream()
    users_list = []

    for user in user_ref:
        user_data = user.to_dict()
        user_data["id"] = user.id
        subcollections_data = getAllSubcollections(
            db.collection(userCollectionRef).document(user.id)
        )
        newData = {**user_data, **subcollections_data}
        users_list.append(newData)

    return json.dumps(users_list, indent=2), 200


def getUserDocument(user_id):
    errors = {}
    user_ref = db.collection(userCollectionRef).document(user_id)

    if not checkUserDocument(user_id):
        errors["nomeUtente"] = "Utente non trovato"
        return jsonify(errors), 404

    user = user_ref.get().to_dict()

    subcollections_data = getAllSubcollections(user_ref)
    newData = {**user, **subcollections_data}
    return json.dumps(newData, indent=2), 200


def getPortfolioDocument(user_id, portfolio_id):
    errors = {}

    if not checkPortfolioDocument(user_id, portfolio_id):
        errors["portfolio"] = "portfolioCollectionRefo non trovato"
        return jsonify(errors), 404

    portfolio_ref = (
        db.collection(userCollectionRef)
        .document(user_id)
        .collection(portfolioCollectionRef)
        .document(portfolio_id)
    )

    portfolio = portfolio_ref.get()

    data = portfolio.to_dict()
    subcollections_data = getAllSubcollections(portfolio_ref)
    newData = {**data, **subcollections_data}
    return json.dumps(newData, indent=2), 200


# ==== POST ====
def createUserDocument(newUser, user_uid):
    newUser["dataIscrizione"] = timestamp.SERVER_TIMESTAMP

    db.collection("Utenti").document(user_uid).set(newUser)

    return (
        json.dumps({"message": "Utente creato con successo!"}, indent=2),
        201,
    )


def createPortfolioDocument(user_id, newPortfolio):
    errors = {}

    if newPortfolio["name"] is None:
        errors["name"] = "Nome obbligatorio"
        return jsonify(errors), 400

    newPortfolio["dataCreazione"] = timestamp.SERVER_TIMESTAMP

    if not checkUserDocument(user_id):
        errors["nomeUtente"] = "Nome utente non trovato"
        return jsonify(errors), 404

    db.collection(userCollectionRef).document(user_id).collection(
        portfolioCollectionRef
    ).add(newPortfolio)

    return (
        json.dumps(
            {"message": "portfolioCollectionRefo creato con successo!"},
            indent=2,
        ),
        201,
    )


def createFakeTransactionDocument(user_id, portfolio_id, transaction_data):
    errors = {}

    if not checkPortfolioDocument(user_id, portfolio_id):
        errors["portfolio"] = "Portafoglio non trovato"
        return jsonify(errors), 404

    transaction_data["value"] = float(
        transaction_data["value"]
    )  # Assicurati che sia numerico
    transaction_data["timestamp"] = transaction_data.get(
        "timestamp"
    )  # Potresti voler convertire a formato datetime

    db.collection(userCollectionRef).document(user_id).collection(
        portfolioCollectionRef
    ).document(portfolio_id).collection(transazioniCollectionRef).add(
        transaction_data
    )

    return jsonify({"message": "Transazione aggiunta con successo!"}), 201


def createRealTransactionDocument(user_id, portfolio_id, transaction_data):
    errors = {}

    if not checkPortfolioDocument(user_id, portfolio_id):
        errors["portfolio"] = "Portafoglio non trovato"
        return jsonify(errors), 404

    transaction_data["value"] = float(transaction_data["value"])
    transaction_data["timestamp"] = transaction_data.get("timestamp")

    try:
        timestamp_str = transaction_data["timestamp"]
        dt = parser.isoparse(timestamp_str)  # più flessibile
    except Exception:
        return jsonify({"message": "Formato timestamp non valido"}), 400

    data = dt.strftime("%Y-%m-%d")
    giorno_successivo = (dt + timedelta(days=1)).strftime("%Y-%m-%d")

    try:
        nomeAsset = transaction_data["asset"]
        valore = float(transaction_data["value"])

        valore_acquisto = getHistoricalData(nomeAsset, data, giorno_successivo)
        quantità = valore / valore_acquisto
        transaction_data["quantità"] = quantità
        transaction_data["valore_acquisto"] = valore_acquisto

    except Exception:
        return jsonify({"message": "Asset non esistente!"}), 400

    db.collection(userCollectionRef).document(user_id).collection(
        portfolioCollectionRef
    ).document(portfolio_id).collection(transazioniCollectionRef).add(
        transaction_data
    )

    return jsonify({"message": "Transazione aggiunta con successo!"}), 201


def deleteTransaction(user_id, portfolio_id, transaction_id):
    errors = {}

    if not checkPortfolioDocument(user_id, portfolio_id):
        errors["portfolio"] = "Portafoglio non trovato"
        return jsonify(errors), 404

    transaction_ref = (
        db.collection(userCollectionRef)
        .document(user_id)
        .collection(portfolioCollectionRef)
        .document(portfolio_id)
        .collection(transazioniCollectionRef)
        .document(transaction_id)
    )

    if not transaction_ref.get().exists:
        errors["transazione"] = "Transazione non trovata"
        return jsonify(errors), 404

    transaction_ref.delete()
    return jsonify({"message": "Transazione eliminata con successo"}), 200


def changePortfolioVisibility(user_id, portfolio_id, isPublic):
    errors = {}

    if not checkPortfolioDocument(user_id, portfolio_id):
        errors["portfolio"] = "Portafoglio non trovato"
        return jsonify(errors), 404

    db.collection(userCollectionRef).document(user_id).collection(
        portfolioCollectionRef
    ).document(portfolio_id).update({"isVisible": isPublic})

    return jsonify({"message": "Visibilità modifica con successo!"}), 201


# ==== TRANSACTIONS ====
# Funzione per ottenere tutte le transazioni
def getAllTransactions(user_id):
    errors = {}

    if not checkUserDocument(user_id):
        errors["nomeUtente"] = "Utente non trovato"
        return jsonify(errors), 404

    all_transactions = []

    # Ottengo tutti i portafogli dell'utente
    user_portfolios = (
        db.collection(userCollectionRef)
        .document(user_id)
        .collection(portfolioCollectionRef)
        .stream()
    )

    for portfolio in user_portfolios:
        portfolio_data = portfolio.to_dict()
        portfolio_id = portfolio.id

        # Ottengo tutte le transazioni del portafoglio
        transactions = (
            db.collection(userCollectionRef)
            .document(user_id)
            .collection(portfolioCollectionRef)
            .document(portfolio_id)
            .collection(transazioniCollectionRef)
            .stream()
        )

        for transaction in transactions:
            transaction_data = transaction.to_dict()
            transaction_data["id"] = transaction.id
            transaction_data["portfolioId"] = portfolio_id
            transaction_data["portfolioName"] = portfolio_data.get(
                "name", "Sconosciuto"
            )

            if "value" in transaction_data:
                try:
                    transaction_data["value"] = float(
                        transaction_data["value"]
                    )
                except (ValueError, TypeError):
                    transaction_data["value"] = 0.0

            all_transactions.append(transaction_data)

    # Ordino le transazioni per data (timestamp) in ordine decrescente
    all_transactions.sort(key=lambda x: x.get("timestamp", ""), reverse=True)

    return json.dumps(all_transactions, indent=2), 200


# Funzione per filtrare le transazioni in base a criteri
def filterTransactions(user_id, filters=None):
    errors = {}

    if not checkUserDocument(user_id):
        errors["nomeUtente"] = "Utente non trovato"
        return jsonify(errors), 404

    # Recupero tutte le transazioni
    all_transactions_json, status_code = getAllTransactions(user_id)
    if status_code != 200:
        return all_transactions_json, status_code

    all_transactions = json.loads(all_transactions_json)
    filtered_transactions = all_transactions

    # Applico i filtri se specificati
    if filters:
        if "portfolioId" in filters and filters["portfolioId"]:
            filtered_transactions = [
                t
                for t in filtered_transactions
                if t["portfolioId"] == filters["portfolioId"]
            ]

        if "asset" in filters and filters["asset"]:
            filtered_transactions = [
                t
                for t in filtered_transactions
                if t["asset"] == filters["asset"]
            ]

        if "dateFrom" in filters and filters["dateFrom"]:
            filtered_transactions = [
                t
                for t in filtered_transactions
                if t["timestamp"] >= filters["dateFrom"]
            ]

        if "dateTo" in filters and filters["dateTo"]:
            filtered_transactions = [
                t
                for t in filtered_transactions
                if t["timestamp"] <= filters["dateTo"]
            ]

        if "valueMin" in filters and filters["valueMin"] is not None:
            try:
                min_value = float(filters["valueMin"])
                filtered_transactions = [
                    t
                    for t in filtered_transactions
                    if t.get("value", 0) >= min_value
                ]
            except (ValueError, TypeError):
                pass

        if "valueMax" in filters and filters["valueMax"] is not None:
            try:
                max_value = float(filters["valueMax"])
                filtered_transactions = [
                    t
                    for t in filtered_transactions
                    if t.get("value", 0) <= max_value
                ]
            except (ValueError, TypeError):
                pass

    return json.dumps(filtered_transactions, indent=2), 200


# funzione per eliminare un portafoglio
def deletePortfolioDocument(user_id, portfolio_id):
    """
    Elimina un portafoglio e tutte le sue transazioni associate.

    Args:
        user_id: l'ID dell'utente proprietario del portafoglio.
        portfolio_id: l'ID del portafoglio da eliminare.

    Returns:
        Una risposta JSON che conferma l'eliminazione o riporta eventuali errori.
    """
    errors = {}

    if not checkUserDocument(user_id):
        errors["nomeUtente"] = "Utente non trovato"
        return jsonify(errors), 404

    if not checkPortfolioDocument(user_id, portfolio_id):
        errors["portfolio"] = "Portafoglio non trovato"
        return jsonify(errors), 404

    # Riferimento al portafoglio
    portfolio_ref = (
        db.collection(userCollectionRef)
        .document(user_id)
        .collection(portfolioCollectionRef)
        .document(portfolio_id)
    )

    # Prima di eliminare il portafoglio, elimino tutte le transazioni associate
    transactions_ref = portfolio_ref.collection(transazioniCollectionRef)

    # In Firestore non è possibile eliminare direttamente una collezione
    # Bisogna prima recuperare tutti i documenti e poi eliminarli uno per uno
    batch = db.batch()
    docs = transactions_ref.stream()

    for doc in docs:
        batch.delete(doc.reference)

    # Elimino il portafoglio
    batch.delete(portfolio_ref)

    # Eseguo le operazioni in batch per garantire l'atomicità
    batch.commit()

    return jsonify({"message": "Portafoglio eliminato con successo"}), 200


# ==== CAMBIO PASSWORD ====
# Funzione per cambiare la password dell'utente
def changeUserPassword(user_id, new_password):
    """
    Cambia la password di un utente autenticato.

    Args:
        user_id (str): ID dell'utente
        new_password (str): Nuova password

    Returns:
        tuple: Una tupla contenente una risposta JSON e un codice di stato HTTP
    """
    try:
        # Recupero l'email dell'utente dal database
        user_ref = db.collection(userCollectionRef).document(user_id)
        user_doc = user_ref.get()

        if not user_doc.exists:
            return jsonify({"error": "Utente non trovato"}), 404

        user_data = user_doc.to_dict()
        email = user_data.get("email")

        if not email:
            return jsonify({"error": "Email utente non trovata"}), 404

        try:
            # Utilizzo la Firebase Admin SDK per aggiornare la password
            user = auth.get_user(user_id)

            # Verifico se l'utente ha un provider Google
            providers = [
                provider.provider_id
                for provider in user.provider_data
                if provider.provider_id
                in ["google.com", "https://accounts.google.com"]
            ]

            if providers:
                return (
                    jsonify(
                        {
                            "error": "Impossibile modificare la password di un account Google"
                        }
                    ),
                    400,
                )

            # Cambio la password dell'utente
            auth.update_user(user_id, password=new_password)

            return (
                jsonify({"message": "Password aggiornata con successo"}),
                200,
            )

        except auth.UserNotFoundError:
            return jsonify({"error": "Utente non trovato"}), 404

    except Exception as e:
        return jsonify({"error": f"Errore nel cambio password: {str(e)}"}), 500


def getSharedData(shared_id):
    errors = []
    shared_ref = db.collection(sharedCollectionRef).document(shared_id)

    if not checkSharedDocument(shared_id):
        errors["sharedlink"] = "Link Condiviso non trovato"
        return jsonify(errors), 404

    data = shared_ref.get().to_dict()

    return json.dumps(data, indent=2), 200


# ==== RESET PASSWORD ====
# Funzione per reset password dimenticata
def sendPasswordResetEmail(email):
    """
    Invia un'email di reset password all'utente.

    Args:
        email (str): l'indirizzo email dell'utente.

    Returns:
        tuple: una tupla contenente una risposta JSON e un codice di stato HTTP.
    """
    try:
        # Prima verifico se l'email è associata a un utente esistente
        users_ref = db.collection(userCollectionRef)
        query = users_ref.where("email", "==", email).limit(1).get()

        if not query or len(query) == 0:
            return (
                jsonify({"error": "Nessun account trovato con questa email"}),
                404,
            )

        # Verifico se l'utente ha un provider Google prima di inviare il reset
        user_email = query[0].to_dict().get("email")
        try:
            # Cerco l'utente in Firebase Auth usando l'email
            user = auth.get_user_by_email(user_email)
            providers = [
                provider.provider_id for provider in user.provider_data
            ]

            if "google.com" in providers:
                return (
                    jsonify(
                        {
                            "error": "Questo account utilizza Google per l'accesso. Non è possibile resettare la password."
                        }
                    ),
                    400,
                )
        except Exception:
            # Se non trova l'utente in Auth continua comunque (potrebbe essere solo nel Firestore)
            pass

        # Genero il link di reset password usando Firebase
        link = auth.generate_password_reset_link(email)

        print(f"Link di reset generato: {link}")

        return (
            jsonify(
                {"message": "Email di reset password inviata con successo"}
            ),
            200,
        )
    except auth.UserNotFoundError:
        return (
            jsonify({"error": "Nessun account trovato con questa email"}),
            404,
        )
    except Exception as e:
        print(f"Errore nell'invio dell'email di reset: {str(e)}")
        return (
            jsonify(
                {"error": f"Errore nell'invio dell'email di reset: {str(e)}"}
            ),
            500,
        )


# ==== REMOVE ACCOUNT====
# Funzioni per rimuovere l'account


def deleteUserAccount(user_id):
    """
    Elimina completamente un account utente e tutti i dati associati.

    Questa funzione esegue le seguenti operazioni:
    1. elimina tutti i portafogli dell'utente e le relative transazioni
    2. elimina il documento utente da Firestore
    3. elimina l'utente da Firebase Authentication

    Args:
        user_id: l'ID dell'utente da eliminare

    Returns:
        tuple: una tupla contenente una risposta JSON e un codice di stato HTTP
    """
    errors = {}

    try:
        # Verifico se l'utente esiste
        if not checkUserDocument(user_id):
            errors["utente"] = "Utente non trovato"
            return jsonify(errors), 404

        # Recupero la collezione dei portafogli dell'utente
        portfolios_ref = (
            db.collection(userCollectionRef)
            .document(user_id)
            .collection(portfolioCollectionRef)
        )
        portfolios = portfolios_ref.stream()

        # Creo un batch per operazioni atomiche
        batch = db.batch()

        # Elimino tutti i portafogli e le relative transazioni
        for portfolio in portfolios:
            portfolio_id = portfolio.id
            # Recupero le transazioni di questo portafoglio
            transactions_ref = portfolios_ref.document(
                portfolio_id
            ).collection(transazioniCollectionRef)
            transactions = transactions_ref.stream()

            # Elimino tutte le transazioni
            for transaction in transactions:
                batch.delete(transaction.reference)

            # Elimino il portafoglio
            batch.delete(portfolio.reference)

        # Elimino il documento utente da Firestore
        user_ref = db.collection(userCollectionRef).document(user_id)
        batch.delete(user_ref)

        # Eseguo tutte le eliminazioni in Firestore in modo atomico
        batch.commit()

        # Elimino l'utente da Firebase Authentication
        try:
            auth.delete_user(user_id)
        except auth.UserNotFoundError:
            pass

        return jsonify({"message": "Account eliminato con successo"}), 200

    except Exception as e:
        return (
            jsonify(
                {
                    "error": f"Errore durante l'eliminazione dell'account: {str(e)}"
                }
            ),
            500,
        )


def deleteUserData(user_id):
    """
    Elimina tutti i dati di un utente (portafogli e transazioni) senza eliminare l'account.

    Questa funzione è utile per gli account Google, dove vogliamo mantenere l'account
    ma eliminare i dati associati.

    Args:
        user_id: l'ID dell'utente di cui eliminare i dati

    Returns:
        tuple: una tupla contenente una risposta JSON e un codice di stato HTTP
    """
    errors = {}

    try:
        # Verifico se l'utente esiste
        if not checkUserDocument(user_id):
            errors["utente"] = "Utente non trovato"
            return jsonify(errors), 404

        # Recupero la collezione dei portafogli dell'utente
        portfolios_ref = (
            db.collection(userCollectionRef)
            .document(user_id)
            .collection(portfolioCollectionRef)
        )
        portfolios = portfolios_ref.stream()

        # Creo un batch per operazioni atomiche
        batch = db.batch()

        # Elimino tutti i portafogli e le relative transazioni
        for portfolio in portfolios:
            portfolio_id = portfolio.id
            # Recupero le transazioni di questo portafoglio
            transactions_ref = portfolios_ref.document(
                portfolio_id
            ).collection(transazioniCollectionRef)
            transactions = transactions_ref.stream()

            # Elimino tutte le transazioni
            for transaction in transactions:
                batch.delete(transaction.reference)

            # Elimino il portafoglio
            batch.delete(portfolio.reference)

        # Eseguo tutte le eliminazioni in Firestore in modo atomico
        batch.commit()

        return (
            jsonify({"message": "Dati dell'account eliminati con successo"}),
            200,
        )

    except Exception as e:
        return (
            jsonify(
                {"error": f"Errore durante l'eliminazione dei dati: {str(e)}"}
            ),
            500,
        )


def createSharedData(newSharedData, shared_id):
    db.collection(sharedCollectionRef).document(shared_id).set(newSharedData)

    return (
        json.dumps(
            {"message": "Dati di condivisione creati con successo!"}, indent=2
        ),
        201,
    )


def deleteSharedData(shared_id):
    errors = {}

    if not checkSharedDocument(shared_id):
        errors["sharedlink"] = "Materiale Condiviso non trovato"
        return jsonify(errors), 404

    shared_ref = db.collection(sharedCollectionRef).document(shared_id)

    if not shared_ref.get().exists:
        errors["sharedlink"] = "Materiale Condiviso non trovato"
        return jsonify(errors), 404

    shared_ref.delete()
    return (
        jsonify({"message": "Materiale Condiviso eliminato con successo"}),
        200,
    )
