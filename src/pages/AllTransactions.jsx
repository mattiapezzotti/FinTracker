import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import {
  Container,
  Form,
  Button,
  Spinner,
  Table,
  Row,
  Col,
  Card,
  Alert,
} from 'react-bootstrap';
import { fetchCurrentUser } from '../utils/authUtils';
import { ArrowLeft,ArrowUpCircleFill, ArrowDownCircleFill, DashCircleFill  } from 'react-bootstrap-icons';
import { fetchPrezziMultipli } from '../utils/prezziUtils';

function AllTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [prezziAttuali, setPrezziAttuali] = useState({});
  const [prezziLoading, setPrezziLoading] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    portfolio: '',
    asset: '',
    dateFrom: '',
    dateTo: '',
    valueMin: '',
    valueMax: '',
  });

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        const currentUser = await fetchCurrentUser();

        if (!currentUser) {
          console.warn('Nessun utente autenticato. Salto il fetch.');
          setLoading(false);
          return;
        }

        const response = await fetch(`/api/users/${currentUser}/transazioni`);
        if (!response.ok) throw new Error(`Errore nella richiesta: ${response.status}`);

        const data = await response.json();
        setTransactions(data || []);
      } catch (err) {
        console.error('Errore nel recupero delle transazioni:', err);
        setError('Impossibile caricare le transazioni. Riprova più tardi.');
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, []);

useEffect(() => {
  if (transactions.length === 0) return;

  const assetList = [...new Set(transactions.map(t => t.asset))];
  fetchPrezziMultipli(assetList, setPrezziAttuali, setPrezziLoading);
}, [transactions]);

  const portfolios = [...new Set(transactions.map((t) => t.portfolioName))];
  const assets = [...new Set(transactions.map((t) => t.asset))];

  const applyFilters = (transaction) => {
    if (filters.portfolio && transaction.portfolioName !== filters.portfolio) return false;
    if (filters.asset && transaction.asset !== filters.asset) return false;

    const transDate = new Date(transaction.timestamp);
    if (filters.dateFrom && transDate < new Date(filters.dateFrom)) return false;
    if (filters.dateTo && transDate > new Date(filters.dateTo)) return false;

    if (filters.valueMin && transaction.value < parseFloat(filters.valueMin)) return false;
    if (filters.valueMax && transaction.value > parseFloat(filters.valueMax)) return false;

    return true;
  };

  const filteredTransactions = transactions.filter(applyFilters);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const clearFilters = () => {
    setFilters({
      portfolio: '',
      asset: '',
      dateFrom: '',
      dateTo: '',
      valueMin: '',
      valueMax: '',
    });
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <Spinner animation="border" variant="primary" />
        <span className="ms-2">Caricamento transazioni...</span>
      </Container>
    );
  }

  if (error) {
    return <Alert variant="danger" className="m-3">{error}</Alert>;
  }

  const totalValue = filteredTransactions.reduce((acc, t) => acc + (t.value || 0), 0);
  const totalValueAttuale = filteredTransactions.reduce((acc, transazione) => {
    const prezzoAttuale = prezziAttuali[transazione.asset];
    return acc + (prezzoAttuale && transazione.quantità ? prezzoAttuale * transazione.quantità : 0);
}, 0) ?? 0;

  return (
    <Container className="py-4">
      <h1 className="mb-4">Tutte le transazioni</h1>

      <Card className="mb-4">
        <Card.Header>Filtri</Card.Header>
        <Card.Body>
          <Row className="g-3">
            {/* Filtri */}
            <Col md={4}>
              <Form.Group>
                <Form.Label>Portafoglio</Form.Label>
                <Form.Select name="portfolio" value={filters.portfolio} onChange={handleFilterChange}>
                  <option value="">Tutti</option>
                  {portfolios.map((p) => <option key={p}>{p}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label>Asset</Form.Label>
                <Form.Select name="asset" value={filters.asset} onChange={handleFilterChange}>
                  <option value="">Tutti</option>
                  {assets.map((a) => <option key={a}>{a}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label>Da data</Form.Label>
                <Form.Control type="date" name="dateFrom" value={filters.dateFrom} onChange={handleFilterChange} />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label>A data</Form.Label>
                <Form.Control type="date" name="dateTo" value={filters.dateTo} onChange={handleFilterChange} />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label>Valore minimo</Form.Label>
                <Form.Control type="number" name="valueMin" value={filters.valueMin} onChange={handleFilterChange} />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label>Valore massimo</Form.Label>
                <Form.Control type="number" name="valueMax" value={filters.valueMax} onChange={handleFilterChange} />
              </Form.Group>
            </Col>
          </Row>
          <Button variant="danger" onClick={clearFilters} className="mt-3">
            Cancella filtri
          </Button>
        </Card.Body>
      </Card>

      {/* Tabella */}
      {filteredTransactions.length === 0 ? (
        <Alert variant="info">Nessuna transazione trovata con i filtri selezionati.</Alert>
      ) : (
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>Data</th>
              <th>Portafoglio</th>
              <th>Asset</th>
              <th>Valore All'Acquisto</th>
              <th>Quantità Acquistata</th>
              <th>Valore Attuale</th>
              <th>Rendimento</th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.map((t) => {
              const prezzoAttuale = prezziAttuali[t.asset];
              const isLoadingPrezzo = prezziLoading[t.asset];
              const valoreCorrente = !isNaN(prezzoAttuale) && t.quantità
                ? (prezzoAttuale * t.quantità).toFixed(2)
                : NaN;
              const rendimentoPercentuale = !isNaN(valoreCorrente)
                                        ? ((valoreCorrente - t.value) / t.value) * 100
                                        : NaN;

              return (
                <tr key={t.id}>
                  <td>{new Date(t.timestamp).toLocaleString()}</td>
                  <td><Link to={`/portafogli/${t.portfolioId}`}>{t.portfolioName}</Link></td>
                  <td>{t.asset}</td>
                  <td >{'$ '+t.value.toFixed(2)} </td>
                  <td>{Math.trunc(t.quantità * 100) / 100}</td>
                  <td>
                    {isLoadingPrezzo ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      isNaN(valoreCorrente) ? '-' : '$ '+valoreCorrente
                    )}
                  </td>
                  <td style={{ color: rendimentoPercentuale > 0 ? 'green' : rendimentoPercentuale < 0 ? 'red' : 'black' }}>
                    {isLoadingPrezzo? (
                        <Spinner animation="border" size="sm" />
                    ) : !isNaN(rendimentoPercentuale) ? (
                        <>
                        {rendimentoPercentuale.toFixed(2)}%
                        {' '}
                        {rendimentoPercentuale > 0 ? (
                            <ArrowUpCircleFill />
                        ) : rendimentoPercentuale < 0 ? (
                            <ArrowDownCircleFill />
                        ) : (
                            <DashCircleFill />
                        )}
                        </>
                    ) : (
                        '-'
                )}
                </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
      <Card className="my-4">
        <Card.Body>
          <Card.Title>Riepilogo</Card.Title>
          <Card.Text>Totale transazioni: <strong>{filteredTransactions.length}</strong></Card.Text>
          <Card.Text>Totale valore: <strong> $ {totalValue.toFixed(2)}</strong></Card.Text>
          <Card.Text>Totale valore: <strong>$ {totalValueAttuale.toFixed(2)}</strong></Card.Text>
        </Card.Body>
      </Card>

      <div className="text-center">
        <Link to="/portafogli">
          <Button variant="primary" size="lg">
            <ArrowLeft className="me-2" /> Torna ai portafogli
          </Button>
        </Link>
      </div>
    </Container>
  );
}

export default AllTransactions;
