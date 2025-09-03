import { useEffect, useState } from 'react';
import {
  Container,
  Table,
  Spinner,
  Alert
} from 'react-bootstrap';
import Discovery from '../components/Discovery'; // assicurati che il path sia corretto

const World = () => {
  const [topAssets, setTopAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errore, setErrore] = useState(null);

  useEffect(() => {
    const fetchTopAssets = async () => {
      try {
        const res = await fetch('/api/asset/top-assets');
        if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
        const data = await res.json();
        setTopAssets(data);
      } catch (err) {
        setErrore(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTopAssets();
  }, []);

  return (
    <Container className="mt-3">
      {/* Titolo e Top Gainers affiancati */}
      <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
        <h2 className="mb-0 fs-3 d-flex align-items-center gap-2">
          Esplora le tendenze!
          <a
            href="https://finance.yahoo.com/markets/stocks/gainers/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-outline-primary"
          >
            Top Gainers
          </a>
        </h2>
      </div>

      {/* Sottotitolo e form affiancati */}
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <p className="mb-0 fs-6">Top asset più capitalizzati al mondo</p>
        <Discovery />
      </div>

      {loading && <Spinner animation="border" className="mt-3" role="status" />}
      {errore && <Alert variant="danger" className="mt-3">Errore: {errore}</Alert>}

      {!loading && !errore && (
        <div className="table-responsive mt-2">
          <Table striped bordered hover responsive size="sm" className="fs-6">
            <thead>
              <tr>
                <th>#</th>
                <th>Nome</th>
                <th>Capitalizzazione</th>
              </tr>
            </thead>
            <tbody>
              {topAssets.map((asset, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{asset.nome}</td>
                  <td>{asset.capitalizzazione}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </Container>
  );
};

export default World;
