from api.src.yFinanceUtils import (
    getLastRealDataAsset,
    getPortafoglioRealData,
    getHistoricalData,
    getValueFromYahoo,
)
import pytest
import pandas as pd
from unittest.mock import patch


# Test per getLastRealDataAsset
@patch("yfinance.download")
def test_getLastRealDataAsset_success(mock_download):
    # Simuliamo un DataFrame con un solo valore per "Close"
    df = pd.DataFrame({"Close": [110.5]}, index=["2025-05-12"])
    mock_download.return_value = df

    result = getLastRealDataAsset("AAPL")
    # Ora confrontiamo il valore singolo restituito con il valore previsto
    assert result == 110.5  # Confrontiamo il valore singolo con il valore simulato


# Test per getPortafoglioRealData
@patch("yfinance.download")
def test_getPortafoglioRealData_two_assets(mock_download):
    # Simuliamo un DataFrame con lo stesso valore per "Close"
    df = pd.DataFrame({"Close": [120.0]}, index=["2025-05-12"])
    mock_download.return_value = df

    result = getPortafoglioRealData(["AAPL", "MSFT"])
    # Assicuriamoci che il risultato contenga il valore giusto per entrambi gli asset
    assert result == {"AAPL": 120.0, "MSFT": 120.0}


@patch("yfinance.download")
def test_getHistoricalData_success(mock_download):

    df = pd.DataFrame({"Close": [100.0, 101.0]}, index=["2025-05-10", "2025-05-11"])
    mock_download.return_value = df

    result = getHistoricalData("AAPL", "2025-05-10", "2025-05-12")

    expected_value = 101.0  # valore di chiusura del primo giorno nel DataFrame mockato
    assert result == expected_value


# Test per getValueFromYahoo - successo con dati validi
@patch("yfinance.download")
def test_getValueFromYahoo_success(mock_download):
    # Simuliamo un DataFrame con dati di esempio
    data = {
        "Close": [150.0],
        "High": [155.0],
        "Low": [145.0],
        "Open": [148.0],
        "Volume": [1000000],
    }
    df = pd.DataFrame(data, index=[pd.Timestamp("2025-05-15")])
    mock_download.return_value = df

    result = getValueFromYahoo("AAPL")

    assert result == (150.0, 155.0, 145.0, 148.0, 1000000)


# Test per getValueFromYahoo - DataFrame vuoto
@patch("yfinance.download")
def test_getValueFromYahoo_empty_dataframe(mock_download):
    mock_download.return_value = pd.DataFrame()

    result = getValueFromYahoo("AAPL")

    assert result is None


# Test per getValueFromYahoo - Eccezione durante il download
@patch("yfinance.download")
def test_getValueFromYahoo_exception(mock_download):
    mock_download.side_effect = Exception("Errore di rete")

    result = getValueFromYahoo("AAPL")

    assert result is None


# Test per getRealValueMultipleAsset - dati validi con MultiIndex
@patch("yfinance.download")
def test_getRealValueMultipleAsset_multiindex(mock_download):
    from api.src.yFinanceUtils import getRealValueMultipleAsset

    # Simuliamo dati con MultiIndex come restituiti da yfinance per più asset
    tuples = [("Close", "AAPL"), ("Close", "MSFT")]
    columns = pd.MultiIndex.from_tuples(tuples)
    data = pd.DataFrame(
        [[150.0, 250.0]], columns=columns, index=[pd.Timestamp("2025-05-15")]
    )
    mock_download.return_value = data

    result = getRealValueMultipleAsset(["AAPL", "MSFT"])
    assert result == {"AAPL": 150.0, "MSFT": 250.0}


# Test per getRealValueMultipleAsset - dati validi senza MultiIndex
@patch("yfinance.download")
def test_getRealValueMultipleAsset_single_column(mock_download):
    from api.src.yFinanceUtils import getRealValueMultipleAsset

    # Simuliamo un DataFrame con una sola colonna
    df = pd.DataFrame({"Close": [123.45]}, index=[pd.Timestamp("2025-05-15")])
    mock_download.return_value = df

    result = getRealValueMultipleAsset(["AAPL"])
    assert result == {"AAPL": 123.45}


# Test per getRealValueMultipleAsset - DataFrame vuoto
@patch("yfinance.download")
def test_getRealValueMultipleAsset_empty(mock_download):
    from api.src.yFinanceUtils import getRealValueMultipleAsset

    mock_download.return_value = pd.DataFrame()

    result = getRealValueMultipleAsset(["AAPL", "MSFT"])
    assert result == {}


# Test per getRealValueMultipleAsset - Eccezione
@patch("yfinance.download")
def test_getRealValueMultipleAsset_exception(mock_download):
    from api.src.yFinanceUtils import getRealValueMultipleAsset

    mock_download.side_effect = Exception("Errore di rete")

    result = getRealValueMultipleAsset(["AAPL", "MSFT"])
    assert result == {}
