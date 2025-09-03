import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { fetchCurrentUser } from '../utils/authUtils';
import { Button, Form, Container, Row, Col, Stack, Spinner, Modal } from 'react-bootstrap';
import { CreditCard, Trash } from 'react-bootstrap-icons';
import Cookies from 'js-cookie';
import '../styles/PortfolioList.css';
import { fetchPrezziMultipli } from '../utils/prezziUtils';
import Discovery from '../components/Discovery';

function PortfolioList() {
  const [portfolios, setPortfolios] = useState([]);
  const [searchName, setSearchName] = useState('');
  const [loading, setLoading] = useState(true);
  const [prezziCaricati, setPrezziCaricati] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [portfolioToDelete, setPortfolioToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [prezziAttuali, setPrezziAttuali] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const currentUser = await fetchCurrentUser();

        if (!currentUser) {
          console.warn('Nessun utente autenticato. Salto il fetch.');
          setLoading(false);
          return;
        }

        const response = await fetch(`/api/users/${currentUser}/portfolios`);
        if (!response.ok) {
          throw new Error(`Errore nella richiesta: ${response.status}`);
        }

        const data = await response.json();
        setPortfolios(data.Portafogli || []);

        const tuttiGliAsset = data.Portafogli ? data.Portafogli.flatMap(p => p.Transazioni?.map(t => t.asset) || []) : null;
        const assetUnici = [...new Set(tuttiGliAsset)];

        if (tuttiGliAsset && assetUnici.length > 0) {
          fetchPrezziMultipli(assetUnici, (prezzi) => {
            setPrezziAttuali(prezzi);
            setPrezziCaricati(true);
          });
        } else {
            setPrezziCaricati(true);
        }
      } catch (err) {
        console.error('Errore nel recupero dei portafogli:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleDeleteClick = (portfolio, e) => {
    e.preventDefault();
    e.stopPropagation();
    setPortfolioToDelete(portfolio);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!portfolioToDelete) return;

    try {
      setDeleteLoading(true);
      const currentUser = await fetchCurrentUser();

      if (!currentUser) {
        console.error('Nessun utente autenticato');
        return;
      }

      const response = await fetch(`/api/users/${currentUser}/portfolios/${portfolioToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${Cookies.get('authToken')}`
        }
      });

      if (response.ok) {
        setPortfolios(prevPortfolios =>
          prevPortfolios.filter(p => p.id !== portfolioToDelete.id)
        );
        setShowDeleteModal(false);
      } else {
        const errorData = await response.json();
        console.error('Errore nell\'eliminazione del portafoglio:', errorData);
        alert(`Errore: ${errorData.error || 'Si è verificato un problema durante l\'eliminazione'}`);
      }
    } catch (error) {
      console.error('Errore:', error);
      alert('Si è verificato un errore durante l\'eliminazione del portafoglio');
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading || !prezziCaricati) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <Spinner as="span" animation="border" size="xxl" role="status" />
      </Container>
    );
  }

  if (!portfolios || portfolios.length === 0) {
    return (
      <Container>
        <Stack gap={2}>
          <h1>I Miei Portafogli</h1>
          <p>Non hai ancora portafogli. Crea il tuo primo portafoglio!</p>
          <Link to={'/portafogli/new'}>
            <Button>Crea Nuovo Portafoglio</Button>
          </Link>
        </Stack>
      </Container>
    );
  }

  const filteredPortfolios = portfolios.filter((portfolio) =>
    portfolio.name.toLowerCase().includes(searchName.toLowerCase())
  );

  return (
    <Container>
      <Stack gap={2}>
        <div className="d-flex justify-content-between align-items-center">
          <h1 className="mb-0">I Miei Portafogli</h1>
          <Discovery />
        </div>

        <Form>
          <Form.Group className="mb-3" controlId="searchPortfolio">
            <Form.Control
              type="text"
              placeholder="Cerca Portafoglio"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
            />
          </Form.Group>
        </Form>

        <Container>
          <Row key="title" className="fs-4 align-items-center">
            <Col><p className="fw-bold">Nome</p></Col>
            <Col xs={8}><p className="fw-bold">Valore Attuale</p></Col>
            <Col xs={1}><p className="fw-bold">Azioni</p></Col>
          </Row>

          {filteredPortfolios.map((portfolio) => {
            const valoreTotale = portfolio.Transazioni
              ? portfolio.Transazioni.reduce((acc, t) => {
                  const prezzo = prezziAttuali[t.asset];
                  const quantità = t.quantità ?? 0;
                  return acc + (prezzo ? prezzo * quantità : 0);
                }, 0)
              : 0;

            const isCalcolato = portfolio.Transazioni ? portfolio.Transazioni.every(t => prezziAttuali[t.asset] !== undefined) : true;

            return (
              <div key={portfolio.id} className="portfolio-row-container">
                <Link
                  to={`/portafogli/${portfolio.id}`}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <Row className="row-hover align-items-center justify-content-center pt-2 pb-2">
                    <Col className="d-flex align-items-center fs-5">
                      {portfolio.name}
                    </Col>
                    <Col xs={8} className="d-flex align-items-center fs-5">
                      {isCalcolato ? `$ ${valoreTotale?.toFixed(2)}` : <Spinner animation="border" size="sm" />}
                    </Col>
                    <Col xs={1} className="d-flex justify-content-center">
                      <Button
                        variant="danger"
                        size="sm"
                        className="delete-btn"
                        onClick={(e) => handleDeleteClick(portfolio, e)}
                        aria-label={`Elimina portafoglio ${portfolio.name}`}
                      >
                        <Trash />
                      </Button>
                    </Col>
                  </Row>
                </Link>
              </div>
            );
          })}
        </Container>

        <Container className="d-flex justify-content-between">
          <Link to={'/portafogli/new'}>
            <Button>Crea Nuovo Portafoglio</Button>
          </Link>
          <Link to="/transazioni">
            <Button variant="info">
              <CreditCard className="me-1" />
              Visualizza tutte le transazioni
            </Button>
          </Link>
        </Container>
      </Stack>

      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Conferma Eliminazione</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {portfolioToDelete && (
            <>
              <p>Sei sicuro di voler eliminare il portafoglio <strong>{portfolioToDelete.name}</strong>?</p>
              <p className="text-danger">Questa azione è irreversibile.</p>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Annulla
          </Button>
          <Button variant="danger" onClick={confirmDelete} disabled={deleteLoading}>
            {deleteLoading ? <Spinner animation="border" size="sm" /> : 'Elimina'}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default PortfolioList;

