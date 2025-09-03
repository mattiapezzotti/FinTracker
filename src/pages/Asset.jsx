import { useState, useEffect } from 'react';
import {
  Container,
  Form,
  Table,
  Spinner,
  Alert,
  Button,
  InputGroup,
  Modal,
} from 'react-bootstrap';
import { useNavigate } from 'react-router';
import { fetchCurrentUser } from '../utils/authUtils';

const AssetPage = () => {
  const [inputValue, setInputValue] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [assetData, setAssetData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [selectedAsset, setSelectedAsset] = useState(null);
  const [highlightedSymbol, setHighlightedSymbol] = useState(null);
  const [investmentValue, setInvestmentValue] = useState('');
  const [portfolioId, setPortfolioId] = useState('');
  const [portfolios, setPortfolios] = useState([]);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const navigate = useNavigate();

  const handleSearch = () => {
    setSearchTerm(inputValue);
    setSelectedAsset(null);
    setHighlightedSymbol(null);
  };

  const handleAddAsset = async () => {
    if (!selectedAsset || !investmentValue || !portfolioId) {
      alert('Compila tutti i campi per aggiungere un asset.');
      return;
    }

    try {
      const currentUser = await fetchCurrentUser();
      if (!currentUser) {
        alert('Utente non autenticato.');
        return;
      }

      const today = new Date().toISOString();

      const response = await fetch(
        `/api/users/${currentUser}/portfolios/${portfolioId}/transactions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            asset: selectedAsset.symbol,
            value: parseFloat(investmentValue),
            timestamp: today,
          }),
        }
      );

      if (!response.ok) {
        const err = await response.json();
        alert(`Errore: ${err.message || 'Aggiunta fallita'}`);
        return;
      }

      setShowSuccessModal(true);
      setSelectedAsset(null);
      setInvestmentValue('');
      // NON resettare portfolioId qui!
      setHighlightedSymbol(null);
    } catch (err) {
      console.error('Errore nella richiesta:', err);
      alert('Errore di rete');
    }
  };

  const toggleSelectAsset = () => {
    if (highlightedSymbol === assetData.symbol) {
      setSelectedAsset(null);
      setHighlightedSymbol(null);
    } else {
      setSelectedAsset(assetData);
      setHighlightedSymbol(assetData.symbol);
    }
  };

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setAssetData(null);
      setError(null);
      return;
    }

    const fetchAsset = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/asset/${encodeURIComponent(searchTerm.toUpperCase())}`
        );

        if (response.status === 404) {
          setError(`Asset "${searchTerm.toUpperCase()}" non trovato.`);
          setAssetData(null);
        } else if (response.status === 500) {
          const errorData = await response.json().catch(() => ({}));
          setError(errorData.error || 'Errore interno al server.');
          setAssetData(null);
        } else if (response.ok) {
          const data = await response.json();
          setAssetData({ symbol: searchTerm.toUpperCase(), ...data });
        } else {
          setError(`Errore sconosciuto: ${response.status}`);
          setAssetData(null);
        }
      } catch {
        setError('Errore di rete o server non raggiungibile');
        setAssetData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchAsset();
  }, [searchTerm]);

  useEffect(() => {
    const fetchPortfolios = async () => {
      try {
        const currentUser = await fetchCurrentUser();
        if (!currentUser) {
          console.warn('Nessun utente autenticato.');
          return;
        }

        const response = await fetch(`/api/users/${currentUser}/portfolios`);
        if (!response.ok) throw new Error('Errore nel fetch dei portafogli');
        const data = await response.json();
        setPortfolios(data.Portafogli || []);
      } catch (error1) {
        console.error('Errore nel caricamento dei portafogli:', error1);
      }
    };

    fetchPortfolios();
  }, []);

  const handleCloseModal = () => {
    setShowSuccessModal(false);
    setPortfolioId(''); // qui resetti portfolioId dopo la navigazione o chiusura
  };

  return (
    <Container className="mt-4">
      <h2>Asset</h2>

      <Form.Group className="mb-3">
        <Form.Label>Cerca un asset (Ticker)</Form.Label>
        <div style={{ maxWidth: '300px' }}>
          <InputGroup>
            <Form.Control
              type="text"
              placeholder="Es. TSLA, NVDA"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              autoComplete="off"
            />
            <Button variant="primary" onClick={handleSearch}>
              Cerca
            </Button>
          </InputGroup>
        </div>
      </Form.Group>

      {loading && (
        <div className="mt-3">
          <Spinner animation="border" role="status" size="sm" /> Caricamento...
        </div>
      )}

      {error && <Alert variant="danger" className="mt-3">{error}</Alert>}

      {assetData && !error && (
        <Table striped bordered hover responsive className="mt-3">
          <thead>
            <tr>
              <th>Ticker</th>
              <th>Close</th>
              <th>High</th>
              <th>Low</th>
              <th>Open</th>
              <th>Volume</th>
              <th>Aggiungi</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{assetData.symbol}</td>
              <td>{assetData.close}</td>
              <td>{assetData.high}</td>
              <td>{assetData.low}</td>
              <td>{assetData.open}</td>
              <td>{assetData.volume.toLocaleString()}</td>
              <td>
                <Button
                  variant={highlightedSymbol === assetData.symbol ? 'primary' : 'outline-primary'}
                  onClick={toggleSelectAsset}
                >
                  Aggiungi al portafoglio
                </Button>
              </td>
            </tr>
          </tbody>
        </Table>
      )}

      {selectedAsset && (
        <Form className="mt-5">
          <h4>Aggiungi Asset: {selectedAsset.symbol}</h4>

          <Form.Group className="mb-3">
            <Form.Label>Valore da investire (USD)</Form.Label>
            <Form.Control
              type="number"
              placeholder="Es. 100000"
              value={investmentValue}
              onChange={(e) => setInvestmentValue(e.target.value)}
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Portafoglio</Form.Label>
            <Form.Select
              value={portfolioId}
              onChange={(e) => setPortfolioId(e.target.value)}
            >
              <option value="">Seleziona un portafoglio</option>
              {portfolios.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Button variant="success" onClick={handleAddAsset}>
            Aggiungi Asset
          </Button>
        </Form>
      )}

      <Modal show={showSuccessModal} onHide={handleCloseModal} centered>
        <Modal.Header closeButton>
          <Modal.Title>Asset aggiunto con successo</Modal.Title>
        </Modal.Header>
        <Modal.Body>Vuoi andare alla pagina del portafoglio selezionato?</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            No
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              navigate(`/portafogli/${portfolioId}`);
              handleCloseModal();
            }}
          >
            Sì
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default AssetPage;


