# FinTracker 

## Installazione
Controlla che Python e Node siano installati correttamente.

Per installare le dipendenze che l'app richiede:
1. usa venv (non obbligatorio) `py -3 -m venv .venv`
2. (se hai installato venv) `.venv\Scripts\activate`
3. installa flask `pip install Flask`
4. installa dipendende python `pip install -r /api/static/requirements.txt`
5. installa moduli js `npm install`

Per utilizzare la maggiorparte delle funzionalità di FinTracker (in locale) è richiesto aggiungere l'account service.
aggiungi i due account di servizio **SEGRETI** a `api/credentials`:
- `firebase_credential_live.json` per la versione live del database.
- `firebase_credential_test.json` per la versione test del database.

## Far partire FinTracker
Apri due CMD con path iniziale la cartella del progetto
Nel primo
1. `cd api/src`
2. `python server.py`

Nel secondo
1. `npm start`
2. Apri [http://localhost:3000](http://localhost:3000) nel tuo browser (dovrebbe aprirsi automaticamente).

Per vedere il file swagger naviga a [http://localhost:5000/api/docs](http://localhost:5000/api/docs)

## Contribuire a FinTracker
Crea un tuo branch e lavora! Ricordati di creare i test per ogni cosa che fai
Prima di creare la merge request assicurati che:
1. non ci siano conflitti
2. aggiungi la documentazione necessaria, per documentare gli endpoint usiamo `swagger`
3. tutti i test (usiamo `pytest` e `jest`) passino senza errori
   1. backend: `cd api/test` e poi `pytest`
   2. frontend: `npm test`
4. i lint (usiamo `flake8, black` ed `eslint`) non diano errori o warning
   1. backend: `flake8 api/src --max-line-length=130` e `black api/src`
   2. frontend: `npm run lint`
5. Assicurati di utilizzare il corretto database firebase per effettuare i test
   1. in `src/utils/authUtils.js` trovi `firebaseConfigLive` e `firebaseConfigTest`
   2. in `api/src/firebaseUtils.js` trovi il tipo certificato da intercambiare da `live` a `test`

### Link Utili
Se hai dei test non unitari ti consigliamo di riportarli in questo file [excel](https://docs.google.com/spreadsheets/d/1rbMwmx6-I1qfs1V4zIIj_wlQD84EcNeZHGZsVwpWAls/edit?usp=sharing).

## File System
Il progetto è suddiviso in due cartelle principali
- `/api/` per il backend
  - `/credentials/` con gli account di servizio di Firebase
  - `/static/` contiene il file swagger e i requirements
  - `/test/` contiene i test
  - `/src/` contiene i vari file python del backend
    - `server.py`: la classe principale di impostazione del backend
    - `firebaseUtils`: gestisce la logica di collegamento con Firebase
    - `yFinanceUtils`: gestisce la logica di collegamento con Yahoo Finance
    - `asset.py`, `auth.py`,`shared.py`,`user.py`: classi wrapper per gestire gli endpoint api
- `/src/` per il frontend
  - `index.js` è il file root dove è contenuto il sito
  - `/components/` contiene i vari componenti React
  - `/pages/` contiene le varie pagine React
  - `/style/` contiene lo stile css
  - `/test/` contiene i test
  - `/utils/` contiene classi che aiutano nella gestione dei dati backend
    - `authUtils.js` gestisce i collegamenti con Firebase Auth, con il backend per firebase e aiuta nella gestione dei Cookie utente
    - `financeUtils.js` gestisce i collegamenti con il backend per Yahoo Finance

## Script

### `npm start`

Lancia l'app localmente a localhost:3000.\

### `npm test`

Lancia i vari test frontend dell'app.\

### `npm run lint` e `npm run lint-fix`

Esegue eslint per controllare che la sintassi sia corretta. lint-fix permette di risolvere automaticamente alcuni errori.\

### `npm run build`

Builda l'app pronta per essere distribuita e deployata.\