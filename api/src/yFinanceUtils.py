import yfinance as yf
import pandas as pd
import requests
from bs4 import BeautifulSoup


# Ritorna l'ultimo valore registrato dell'asset
def getLastRealDataAsset(nome, period="1d"):
    try:

        nomeDf = yf.download(nome, period=period, auto_adjust=True)
        return float(nomeDf["Close"].iloc[-1].item())
    except Exception as e:
        # Gestione degli errori (es. rate limit) con un retry
        print(f"Errore durante il download per {nome}: {e}")


# Ritorna una lista contente l'ultimo valore reale di ogni asset nel portafoglio
def getPortafoglioRealData(portafoglio_asset_nome):
    portafoglio_asset = {}
    for asset_nome in portafoglio_asset_nome:
        portafoglio_asset[asset_nome] = getLastRealDataAsset(asset_nome)

    return portafoglio_asset


# Da usare con parsimonia perchè yfinance ha un limite alle richieste
def getHistoricalData(nome, start_date, end_date, period="1d"):
    try:
        nomeDf = yf.download(
            nome,
            start=start_date,
            end=end_date,
            period=period,
            auto_adjust=True,
        )
        return float(nomeDf["Close"].iloc[-1])
    except Exception as e:
        print(f"Errore durante il download per {nome}: {e}")


def getValueFromYahoo(nome):
    try:
        df = yf.download(nome, auto_adjust=True)
        if df.empty:
            print(f"Nessun dato trovato per {nome}")
            return None

        close = float(df["Close"].iloc[-1])
        high = float(df["High"].iloc[-1])
        low = float(df["Low"].iloc[-1])
        open_ = float(df["Open"].iloc[-1])
        volume = int(df["Volume"].iloc[-1])

        return close, high, low, open_, volume

    except Exception as e:
        print(f"Errore durante il download per {nome}: {e}")
        return None


def getRealValueMultipleAsset(nomi):
    """
    Restituisce i prezzi di chiusura più recenti per una lista di ticker.

    Parametri:
    nomi (list): Lista di ticker (es. ['AAPL', 'MSFT', 'GOOGL'])

    Ritorna:
    dict: Dizionario con ticker come chiavi e prezzi di chiusura come valori.
    """
    try:
        data = yf.download(nomi, period="1d", progress=False, threads=True)

        if data.empty:
            print("Nessun dato disponibile per i ticker forniti.")
            return {}

        if isinstance(data.columns, pd.MultiIndex):
            close_data = data["Close"]
        else:
            close_data = data[["Close"]]
            close_data.columns = [nomi[0]]

        last_date = close_data.dropna().index[-1]

        latest_closes = close_data.loc[last_date].to_dict()

        return latest_closes

    except Exception as e:
        print(f"Errore durante il recupero dei dati: {e}")
        return {}


def getTopAssetLive():
    """
    Estrae in tempo reale i 10 asset più capitalizzati da companiesmarketcap.com
    """
    url = "https://companiesmarketcap.com/assets-by-market-cap/"
    headers = {"User-Agent": "Mozilla/5.0"}
    response = requests.get(url, headers=headers)
    response.raise_for_status()  # solleva eccezione se errore HTTP

    soup = BeautifulSoup(response.text, "html.parser")
    table = soup.find("table")

    if not table:
        raise ValueError("Tabella non trovata nella pagina HTML")

    rows = table.find_all("tr")[1:11]  # Prime 10 righe con dati

    top_assets = []
    for row in rows:
        cols = row.find_all("td")
        if len(cols) < 3:
            continue
        posizione = cols[0].text.strip()
        nome = cols[1].text.strip()
        capitalizzazione = cols[2].text.strip()

        top_assets.append(
            {
                "posizione": int(posizione),
                "nome": nome,
                "capitalizzazione": capitalizzazione,
            }
        )

    return top_assets
