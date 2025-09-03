import { useEffect, useState } from 'react';
import { Container, Table, Spinner, Alert } from 'react-bootstrap';
import { fetchCurrentUser } from '../utils/authUtils';
import { fetchPrezziMultipli } from '../utils/prezziUtils';

const PortafoglioTotaleView = () => {
  const [transactions, setTransactions] = useState([]);
  const [prezziAttuali, setPrezziAttuali] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const currentUser = await fetchCurrentUser();
        if (!currentUser) throw new Error('Utente non autenticato');

        const res = await fetch(`/api/users/${currentUser}/transazioni`);
        if (!res.ok) throw new Error(`Errore HTTP: ${res.status}`);
        const data = await res.json();
        setTransactions(data || []);
      } catch (err) {
        console.error(err);
        setError('Errore nel caricamento delle transazioni');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    if (transactions.length === 0) return;
    const assetList = [...new Set(transactions.map(t => t.asset))];
    fetchPrezziMultipli(assetList, setPrezziAttuali);
  }, [transactions]);

  const groupByAsset = () => {
    const summary = {};
    for (const t of transactions) {
      if (!summary[t.asset]) {
        summary[t.asset] = {
          quantitàTotale: 0,
          valoreTotale: 0,
          numeroTransazioni: 0
        };
      }
      summary[t.asset].quantitàTotale += t.quantità || 0;
      summary[t.asset].valoreTotale += t.value || 0;
      summary[t.asset].numeroTransazioni += 1;
    }
    return summary;
  };

  const valoreTotaleAcquisto = transactions
    ? transactions.reduce((acc, transazione) => acc + transazione.value, 0)
    : null;

  const valoreTotaleAttuale = transactions?.reduce((acc, transazione) => {
    const prezzoAttuale = prezziAttuali[transazione.asset];
    return acc + (prezzoAttuale && transazione.quantità ? prezzoAttuale * transazione.quantità : 0);
  }, 0) ?? 0;

  const isPrezziCaricati = transactions.length > 0 &&
    transactions.every(t => prezziAttuali.hasOwnProperty(t.asset));

  const rendimentoTotale = transactions.length === 0
    ? 0
    : isPrezziCaricati && valoreTotaleAcquisto > 0
      ? ((valoreTotaleAttuale - valoreTotaleAcquisto) / valoreTotaleAcquisto) * 100
      : null;


  const assetSummary = groupByAsset();

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <Spinner animation="border" />
        <span className="ms-2">Caricamento...</span>
      </Container>
    );
  }

  if (error) {
    return <Alert variant="danger" className="m-4">{error}</Alert>;
  }

  return (
    <Container className="mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="mb-0">Portafoglio Totale</h1>
        <div className="d-flex align-items-center" style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>
          <span className="me-2 text-dark">Rendimento:</span>
          {rendimentoTotale === null ? (
            <Spinner animation="border" size="sm" />
          ) : (
            <span style={{ color: rendimentoTotale >= 0 ? 'green' : 'red' }}>
              {rendimentoTotale.toFixed(2)}%
            </span>
          )}
        </div>
      </div>

      <h6>Valore Totale all'Acquisto: {'$ ' + valoreTotaleAcquisto.toFixed(2)} </h6>
      <h6>Valore Totale Attuale: {'$ ' + valoreTotaleAttuale.toFixed(2)}</h6>

      <Table striped bordered hover responsive>
        <thead>
          <tr>
            <th>Asset</th>
            <th>Numero Transazioni</th>
            <th>Quantità Totale</th>
            <th>Valore Investito</th>
            <th>Prezzo Attuale</th>
            <th>Valore Attuale</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(assetSummary)
            .filter(([, data]) => data.numeroTransazioni > 0)
            .map(([asset, data]) => {
              const prezzoAttuale = prezziAttuali[asset];
              const valoreCorrente = prezzoAttuale ? data.quantitàTotale * prezzoAttuale : null;
              return (
                <tr key={asset}>
                  <td>{asset}</td>
                  <td>{data.numeroTransazioni}</td>
                  <td>{data.quantitàTotale.toFixed(2)}</td>
                  <td>{'$ '+data.valoreTotale.toFixed(2)}</td>
                  <td>{prezzoAttuale ? '$ '+prezzoAttuale.toFixed(2) : 'N/A'}</td>
                  <td>{valoreCorrente ? '$ '+valoreCorrente.toFixed(2) : 'N/A'}</td>
                </tr>
              );
            })}
          {Object.values(assetSummary).every(data => data.numeroTransazioni === 0) && (
            <tr>
              <td colSpan="6" className="text-center">
                Non hai transazioni all'attivo
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </Container>
  );
};

export default PortafoglioTotaleView;
