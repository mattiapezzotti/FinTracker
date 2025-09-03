from flask import request, jsonify, Blueprint
from email_validator import validate_email, EmailNotValidError
import re as regex
from firebaseUtils import (
    registerUser,
    loginUserGoogle,
    get_uid_from_token,
    changeUserPassword,
    sendPasswordResetEmail,
    deleteUserAccount,
    deleteUserData,
    db,
    userCollectionRef,
)
from firebase_admin import auth


auth_bp = Blueprint("account", __name__, url_prefix="/api/auth")


# Metodo che permette la registrazione di un account
@auth_bp.route("/register", methods=["POST"])
def register_user():
    """
    Gestisce la registrazione di un nuovo utente.

    - Valida i dati inviati dall'utente (nomeUtente, email, password).
    - Verifica che il nome utente non contenga spazi e che l'email sia valida.
    - Verifica che la password soddisfi i requisiti di sicurezza (lunghezza, lettere maiuscole,
    lettere minuscole, numeri).
    - Cripta la password usando bcrypt.
    - Se tutti i controlli sono superati, salva i dati dell'utente nel database Firestore.

    **Risposte possibili:**
    - 201 Created: Se l'utente è stato registrato correttamente.
    - 400 Bad Request: Se ci sono errori nei dati inviati dall'utente.

    **Parametri della richiesta (JSON):**
    - nomeUtente (string): Il nome utente scelto dall'utente per l'account.
    - email (string): L'email dell'utente.
    - password (string): La password dell'utente.

    **Risposta (JSON):**
    - message (string): Un messaggio che indica se l'utente è stato registrato con successo o se ci sono errori.
    """
    # Ottieni i dati dal corpo della richiesta (formato JSON)
    data = request.get_json()

    # Estrai i dati dall'input
    nome_utente = data.get("nomeUtente")
    email = data.get("email")
    uid = data.get("uid")
    errors = {}
    password = data.get("password")  # La password inviata dal form
    if uid is not None:
        return loginUserGoogle(email, nome_utente, uid)

    # Controlli campi
    if nome_utente is None:
        errors["nomeUtente"] = "Il nome utente è obbligatorio"
    if email is None:
        errors["email"] = "L'email è obbligatoria"
    if password is None:
        errors["password"] = "La password è obbligatoria"

    # Controllo del nome utente
    if " " in nome_utente:
        errors["nomeUtente"] = "Il nome utente non può contenere spazi"

    # Controllo dell'email
    try:
        validate_email(email)
    except EmailNotValidError:
        errors["email"] = "Email non valida"

    # Verifica se la password è abbastanza sicura
    if len(password) < 6:
        errors["password"] = "La password deve essere lunga almeno 6 caratteri"
    if not regex.search(
        r"[A-Z]", password
    ):  # Verifica la presenza di almeno una lettera maiuscola
        errors["password"] = (
            "La password deve contenere almeno una lettera maiuscola"
        )
    if not regex.search(
        r"[a-z]", password
    ):  # Verifica la presenza di almeno una lettera minuscola
        errors["password"] = (
            "La password deve contenere almeno una lettera minuscola"
        )
    if not regex.search(
        r"[0-9]", password
    ):  # Verifica la presenza di almeno un numero
        errors["password"] = "La password deve contenere almeno un numero"

    # Se ci sono errori, restituisci gli errori per ciascun campo
    if errors:
        return jsonify(errors), 400

    return registerUser(email, nome_utente, password)


@auth_bp.route("/uid", methods=["GET"])
def decode_uid():
    auth_header = request.headers.get("Authorization")

    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        uid = get_uid_from_token(token)
        return jsonify({"uid": uid})

    return (
        jsonify({"error": "Non hai il permesso di accedere a questa risorsa"}),
        401,
    )


# endpoint per il logout
@auth_bp.route("/logout", methods=["POST"])
def logout():
    """
    Gestisce il logout dell'utente.

    La maggior parte del lavoro di logout viene gestita lato client rimuovendo il cookie di autenticazione,
    ma questo endpoint può essere utilizzato per eventuali operazioni aggiuntive lato server.

    **Risposta (JSON):**
    - message (string): un messaggio che indica che il logout è avvenuto con successo.
    """
    return jsonify({"message": "Logout effettuato con successo"}), 200


# endpoint per cambio password
@auth_bp.route("/change-password", methods=["POST"])
def change_password():
    """
    Gestisce il cambio password per un utente autenticato.

    - Richiede il token di autenticazione nell'header
    - Verifica l'identità dell'utente con il token
    - Aggiorna la password con quella nuova

    **Parametri della richiesta (JSON):**
    - newPassword (string): La nuova password scelta dall'utente

    **Risposta (JSON):**
    - message (string): Un messaggio che conferma il cambio password o indica eventuali errori
    """
    auth_header = request.headers.get("Authorization")

    if not auth_header or not auth_header.startswith("Bearer "):
        return jsonify({"error": "Autenticazione richiesta"}), 401

    token = auth_header.split(" ")[1]

    try:
        # Verifico il token e ottieni l'uid dell'utente
        user_id = get_uid_from_token(token)

        # Ottengo i dati dal corpo della richiesta
        data = request.get_json()
        new_password = data.get("newPassword")

        if not new_password:
            return jsonify({"error": "La nuova password è obbligatoria"}), 400

        # Valido la nuova password
        errors = {}
        if len(new_password) < 6:
            errors["password"] = (
                "La password deve essere lunga almeno 6 caratteri"
            )
        elif not regex.search(r"[A-Z]", new_password):
            errors["password"] = (
                "La password deve contenere almeno una lettera maiuscola"
            )
        elif not regex.search(r"[a-z]", new_password):
            errors["password"] = (
                "La password deve contenere almeno una lettera minuscola"
            )
        elif not regex.search(r"[0-9]", new_password):
            errors["password"] = "La password deve contenere almeno un numero"

        if errors:
            return jsonify(errors), 400

        # Effettuo il cambio password
        result, status_code = changeUserPassword(user_id, new_password)
        return result, status_code

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# endpoint per richiesta reset password dimenticata
@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    """
    Gestisce la richiesta di reset della password.

    - Riceve l'email dell'utente che ha dimenticato la password.
    - Verifica che l'email corrisponda a un utente registrato.
    - Invia un'email con un link per reimpostare la password.

    **Parametri della richiesta (JSON):**
    - email (string): l'email dell'utente.

    **Risposta (JSON):**
    - message (string): un messaggio che conferma l'invio dell'email di reset o indica errori.
    """
    try:
        data = request.get_json()
        email = data.get("email")

        if not email:
            return jsonify({"error": "L'email è obbligatoria"}), 400

        # Verifico la validità dell'email
        try:
            validate_email(email)
        except EmailNotValidError:
            return jsonify({"error": "Email non valida"}), 400

        print(f"Richiesta reset password per email: {email}")

        # Chiamo la funzione per inviare l'email di reset password
        result, status_code = sendPasswordResetEmail(email)
        return result, status_code

    except Exception as e:
        print(f"Errore durante la richiesta di reset password: {str(e)}")
        return jsonify({"error": str(e)}), 500


@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():
    """
    Gestisce il reset della password.

    **Risposta (JSON):**
    - message (string): un messaggio che informa l'utente di seguire il link nell'email.
    """
    return (
        jsonify(
            {
                "message": "Segui il link ricevuto via email per completare il reset della password"
            }
        ),
        200,
    )


# endpoint per rimozione account
@auth_bp.route("/delete-account", methods=["POST"])
def delete_account():
    """
    Gestisce l'eliminazione di un account utente.

    Questa funzione verifica l'autenticazione dell'utente tramite token JWT,
    richiede la password per conferma (solo per account non Google) e procede con
    l'eliminazione dell'account e di tutti i dati associati.

    **Parametri della richiesta (JSON):**
    - password (string): la password dell'utente per confermare l'eliminazione (solo per account non Google).

    **Risposta (JSON):**
    - message (string): un messaggio di conferma o errore.
    """
    auth_header = request.headers.get("Authorization")

    if not auth_header or not auth_header.startswith("Bearer "):
        return jsonify({"error": "Autenticazione richiesta"}), 401

    token = auth_header.split(" ")[1]

    try:
        # Verifico il token e ottengo l'uid dell'utente
        user_id = get_uid_from_token(token)

        # Ottengo i dati dal corpo della richiesta
        data = request.get_json()
        password = data.get("password")
        is_google_account = data.get("isGoogleAccount", False)

        # Per account non Google verifico la password
        if not is_google_account and not password:
            return (
                jsonify(
                    {
                        "error": "La password è obbligatoria per confermare l'eliminazione"
                    }
                ),
                400,
            )

        # Recupero l'email dell'utente dal database
        user_ref = db.collection(userCollectionRef).document(user_id)
        user_doc = user_ref.get()

        if not user_doc.exists:
            return jsonify({"error": "Utente non trovato"}), 404

        user_data = user_doc.to_dict()
        email = user_data.get("email")

        if not email:
            return jsonify({"error": "Email utente non trovata"}), 404

        # Verifico se l'utente ha un provider Google
        try:
            user = auth.get_user(user_id)
            providers = [
                provider.provider_id
                for provider in user.provider_data
                if provider.provider_id
                in ["google.com", "https://accounts.google.com"]
            ]

            # Se è un account Google elimino solo i dati, non l'account Firebase
            if providers:
                # Elimino solo i dati, ma mantengo l'account Firebase
                return deleteUserData(user_id)
            else:
                # Per account standard elimino tutto (account + dati)
                return deleteUserAccount(user_id)

        except auth.UserNotFoundError:
            return jsonify({"error": "Utente non trovato"}), 404

    except Exception as e:
        return (
            jsonify(
                {"error": f"Errore nell'eliminazione dell'account: {str(e)}"}
            ),
            500,
        )
