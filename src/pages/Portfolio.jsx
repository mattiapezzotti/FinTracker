import { useEffect, useState} from 'react';
import { fetchCurrentUser, getAuthCookie } from '../utils/authUtils';
import { useParams, Link, useNavigate } from 'react-router';
import { fetchPrezziMultipli } from '../utils/prezziUtils';
import PortfolioPieChart from '../components/PortfolioPieChart';
import {
    Table,
    Container,
    Stack,
    Spinner,
    Button,
    Form,
    Collapse,
    Modal,
    ButtonGroup
} from 'react-bootstrap';
import { ArrowLeft, Trash, ShareFill,ArrowUpCircleFill, ArrowDownCircleFill, DashCircleFill} from 'react-bootstrap-icons';
import Discovery from '../components/Discovery';

function Portfolio() {
    const { portfolioID } = useParams();
    const navigate = useNavigate();
    const [portfolio, setPortfolio] = useState();
    const [showForm, setShowForm] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showPublicVisibilityModal, setShowPublicVisibilityModal] = useState(false);
    const [showPrivateVisibilityModal, setShowPrivateVisibilityModal] = useState(false);
    const [transactionToDelete, setTransactionToDelete] = useState(null);
    const [isChangingVisibiliy, setIsChangingVisibiliy] = useState(false);
    const [showDeletePortfolioModal, setShowDeletePortfolioModal] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [prezziAttuali, setPrezziAttuali] = useState({});
    const [prezziLoading, setPrezziLoading] = useState(true);
    const [newTransaction, setNewTransaction] = useState({
        value: '',
        asset: '',
        timestamp: ''
    });

    const fetchData = async () => {
        try {
            if (!portfolioID) return;
            const currentUser = await fetchCurrentUser();
            if (currentUser) {
                const res = await fetch(`/api/users/${currentUser}/portfolios/${portfolioID}`);
                const data = await res.json();
                setPortfolio(data);
            }
        } catch (err) {
            console.error('Errore:', err);
        }
    };

    useEffect(() => {
        fetchData();
    }, [portfolioID]);

    const handleChange = (e) => {
        setNewTransaction({
            ...newTransaction,
            [e.target.name]: e.target.value
        });
    };

    const handleShare = async () => {
        try {
            let link = 'http://localhost:3000/shared/' + portfolio.shareID;
            await navigator.clipboard.writeText(link);
            alert('Link copiato negli appunti!');
        } catch (err) {
            console.error('Errore nella copia del link:', err);
        }
    };

    const handleAddTransaction = async () => {
        try {
            const now = new Date();
            const inputDate = new Date(newTransaction.timestamp);

            if (inputDate > now) {
                alert('La data della transazione non può essere nel futuro.');
                return;
            }

            if (!newTransaction.value || newTransaction.value.trim() === '') {
                alert('Inserisci un valore!');
                return;
            }

            if (newTransaction.value <= 0) {
                alert('Inserisci un valore positivo!');
                return;
            }

            if (!newTransaction.asset || newTransaction.asset.trim() === '') {
                alert('Inserisci il nome dell\'asset!');
                return;
            }

            if (!newTransaction.timestamp) {
                alert('Inserisci una data!');
                return;
            }

            const currentUser = await fetchCurrentUser();
            const fullTimestamp = newTransaction.timestamp.includes('T')
                ? newTransaction.timestamp
                : `${newTransaction.timestamp}T13:51:50Z`;

            const res = await fetch(`/api/users/${currentUser}/portfolios/${portfolioID}/transactions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    ...newTransaction,
                    timestamp: fullTimestamp
                })
            });

            if (res.ok) {
                setNewTransaction({ value: '', asset: '', timestamp: '' });
                setShowForm(false);
                await fetchData();
            } else {
                console.error('Errore durante il salvataggio della transazione');
            }
        } catch (err) {
            console.error('Errore:', err);
        }
    };

    useEffect(() => {
    if (!portfolio?.Transazioni) return;

        const assetList = [...new Set(portfolio.Transazioni.map(t => t.asset))];
        fetchPrezziMultipli(assetList, setPrezziAttuali, setPrezziLoading);
    }, [portfolio]);


    const confirmDeleteTransaction = (id) => {
        setTransactionToDelete(id);
        setShowDeleteModal(true);
    };

    const confirmDeletePortfolio = async () => {
        try {
            setDeleteLoading(true);
            const currentUser = await fetchCurrentUser();
            const authToken = getAuthCookie();

            const response = await fetch(`/api/users/${currentUser}/portfolios/${portfolioID}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${authToken}`
                }
            });

            if (response.ok) {
                navigate('/portafogli');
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

    const handleDeletePortfolio = () => {
        setShowDeletePortfolioModal(true);
    };

    const handleDeleteConfirmed = async () => {
        try {
            setIsChangingVisibiliy(true);
            const currentUser = await fetchCurrentUser();
            const res = await fetch(`/api/users/${currentUser}/portfolios/${portfolioID}/transactions/${transactionToDelete}`, {
                method: 'DELETE',
            });

            if (res.ok) {
                setPortfolio((prev) => ({
                    ...prev,
                    Transazioni: prev.Transazioni.filter(t => t.id !== transactionToDelete)
                }));
                setShowDeleteModal(false);
                setTransactionToDelete(null);
            } else {
                console.error('Errore nella cancellazione');
            }
        } catch (err) {
            console.error('Errore:', err);
        } finally {
            setIsChangingVisibiliy(false);
        }
    };

    const handleChangeVisibility = async (isPublic) => {
        try {
            setIsChangingVisibiliy(true);
            const userID = await fetchCurrentUser();
            const res = await fetch(`/api/users/${userID}/portfolios/${portfolioID}`, {
                method: 'PATCH',
                body: JSON.stringify({ visibility: isPublic }),
                headers: {
                    'Content-type': 'application/json'
                }
            });

            if (res.ok) {
                const shareID = portfolio.shareID;
                if (isPublic) {
                    await createShareData(userID, portfolioID, shareID);
                } else {
                    await deleteShareData(shareID);
                }

                setShowPublicVisibilityModal(false);
                setShowPrivateVisibilityModal(false);
                setIsChangingVisibiliy(false);

                await fetchData();
            } else {
                console.error('Errore nel cambio visibilità');
            }
        } catch (err) {
            console.error('Errore:', err);
        }
    };

    const createShareData = async (userID, portfolioID, shareID) => {
        try {
            const res = await fetch('/api/shared', {
                method: 'POST',
                body: JSON.stringify({
                    userID : userID,
                    portfolioID : portfolioID,
                    shareID : shareID
                }),
                headers: {
                    'Content-type':'application/json'
                }
            });

            if (!res.ok) {
                console.error('Errore nel cambio visibilità');
            }
        } catch (err) {
            console.error('Errore:', err);
        }
    };

    const deleteShareData = async (shareID) => {
        try {
            const res = await fetch(`/api/shared/${shareID}`, {
                method: 'DELETE',
            });

            if (!res.ok) {
                console.error('Errore nel cambio visibilità');
            }
        } catch (err) {
            console.error('Errore:', err);
        }
    };

    if (!portfolio) {
        return (
            <Container>
                <Spinner as="span" animation="border" size="xxl" role="status" />
            </Container>
        );
    }

    const valoreTotaleAcquisto = portfolio.Transazioni
        ? portfolio.Transazioni.reduce((acc, transazione) => acc + transazione.value, 0)
        : null;


    const valoreTotaleAttuale = portfolio.Transazioni?.reduce((acc, transazione) => {
        const prezzoAttuale = prezziAttuali[transazione.asset];
        return acc + (prezzoAttuale && transazione.quantità ? prezzoAttuale * transazione.quantità : 0);
    }, 0) ?? 0;


    return (
        <Container>
            <Stack gap={2}>
                <div className="d-flex justify-content-between align-items-center">
                                <h1 className="mb-0">
            {portfolio.name}
            </h1>

                    <Discovery />
                </div>
                {valoreTotaleAcquisto !== null ? (
                    <>
                        <h6>Valore Totale all'Acquisto: {'$ '+valoreTotaleAcquisto.toFixed(2)} </h6>
                        <h6>Valore Totale Attuale: {'$ '+valoreTotaleAttuale.toFixed(2)}</h6>
                        <Table striped bordered>
                            <thead>
                                <tr>
                                    <th>Asset</th>
                                    <th>Data Transazione</th>
                                    <th>Valore all'acquisto</th>
                                    <th>Quantità acquistata</th>
                                    <th>Valore Attuale</th>
                                    <th>Rendimento</th>
                                    <th>Azione</th>
                                </tr>
                            </thead>
                            <tbody>
                                {portfolio.Transazioni.map((transazione) => {
                                    const prezzoAttuale = prezziAttuali[transazione.asset];
                                    const isLoading = prezziLoading[transazione.asset];
                                    const valoreCorrente = prezzoAttuale && transazione.quantità
                                        ? prezzoAttuale * transazione.quantità
                                        : NaN;
                                    const rendimentoPercentuale = !isNaN(valoreCorrente)
                                        ? ((valoreCorrente - transazione.value) / transazione.value) * 100
                                        : NaN;
                                    return (
                                        <tr key={transazione.id}>
                                            <td>{transazione.asset}</td>
                                            <td>{new Date(transazione.timestamp).toLocaleString('it-IT')}</td>
                                            <td>{'$ '+transazione.value.toFixed(2)}</td>
                                            <td>{transazione.quantità ? Math.trunc(transazione.quantità * 100) / 100 : '-'}</td>
                                            <td>
                                                {isLoading ? (
                                                    <Spinner animation="border" size="sm" />
                                                ) : (
                                                    isNaN(valoreCorrente) ? '-' : `$ ${valoreCorrente.toFixed(2)}`
                                                )}
                                            </td>
                                            <td style={{ color: rendimentoPercentuale > 0 ? 'green' : rendimentoPercentuale < 0 ? 'red' : 'black' }}>
                                                {isLoading ? (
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
                                            <td>
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    onClick={() => confirmDeleteTransaction(transazione.id)}
                                                >
                                                    Elimina
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    </>
                ) : (
                    <p>Non ci sono transazioni in questo portafoglio.</p>
                )}

                <Button onClick={() => setShowForm(!showForm)} aria-controls="form-collapse" aria-expanded={showForm}>
                    Aggiungi Transazione
                </Button>

                <Collapse in={showForm}>
                    <div id="form-collapse">
                        <Form className="mt-3">
                            <Form.Group className="mb-3">
                                <Form.Label>Valore</Form.Label>
                                <Form.Control
                                    type="number"
                                    name="value"
                                    value={newTransaction.value}
                                    onChange={handleChange}
                                    required
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Asset</Form.Label>
                                <Form.Control
                                    type="text"
                                    name="asset"
                                    value={newTransaction.asset}
                                    onChange={handleChange}
                                    required
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Data e Ora Transazione</Form.Label>
                                <Form.Control
                                    type="datetime-local"
                                    name="timestamp"
                                    max={new Date().toISOString().slice(0, 16)}
                                    value={newTransaction.timestamp}
                                    onChange={handleChange}
                                />
                            </Form.Group>
                            <Button variant="success" onClick={handleAddTransaction}>
                                Salva Transazione
                            </Button>
                        </Form>
                    </div>
                </Collapse>

                <ButtonGroup>
                    <Button
                        variant="danger"
                        onClick={handleDeletePortfolio}
                        aria-label="Elimina portafoglio"
                    >
                        <Trash className="me-1" /> Elimina Portafoglio
                    </Button>
                    {!portfolio.isVisible ?
                        (
                        <Button variant="success" onClick={() => setShowPublicVisibilityModal(true)}>
                            Imposta come Pubblico
                        </Button>) :
                        (
                        <Button variant="danger" onClick={() => setShowPrivateVisibilityModal(true)}>
                            Imposta come Privato
                        </Button>
                        )
                    }
                </ButtonGroup>

                {portfolio.isVisible ? (
                    <Button onClick={handleShare}>
                        <ShareFill /> Condividi Portfolio
                    </Button>
                ) : null}
                {portfolio.Transazioni && portfolio.Transazioni.length > 0 ? (
                    <PortfolioPieChart
                        transazioni={portfolio.Transazioni}
                        prezziAttuali={prezziAttuali}
                    />
                ) : null}



                <Link to="/portafogli" className="fs-5" style={{ textDecoration: 'none' }}>
                    <ArrowLeft /> Torna alla lista portafogli
                </Link>
            </Stack>

            {/* Modal per conferma eliminazione transazione */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Conferma Eliminazione</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Sei sicuro di voler eliminare questa transazione? Questa azione è irreversibile.
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                        Annulla
                    </Button>
                    <Button variant="danger" onClick={handleDeleteConfirmed}>
                        Elimina
                    </Button>
                </Modal.Footer>
            </Modal>
            {/* Modal per conferma vibilità pubblica */}
            <Modal show={showPublicVisibilityModal} onHide={() => setShowPublicVisibilityModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Conferma Rendi Pubblico</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Sei sicuro di voler rendere questo portafoglio pubblico? Chiunque possiede il link potrà vederlo.
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowPublicVisibilityModal(false)}>
                        Annulla
                    </Button>
                    <Button variant="success" onClick={() => handleChangeVisibility(true)}>
                        {isChangingVisibiliy ? <Spinner as="span" animation="border" size="sm" /> : 'Rendi Pubblico'}
                    </Button>
                </Modal.Footer>
            </Modal>
            {/* Modal per conferma vibilità privata */}
            <Modal show={showPrivateVisibilityModal} onHide={() => setShowPrivateVisibilityModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Conferma Rendi Privato</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Sei sicuro di voler rendere questo portafoglio privato? Nessuno apparte te potrà vederlo.
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowPrivateVisibilityModal(false)}>
                        Annulla
                    </Button>
                    <Button variant="danger" onClick={() => handleChangeVisibility(false)}>
                        {isChangingVisibiliy ? <Spinner as="span" animation="border" size="sm" /> : 'Rendi Privato'}
                    </Button>
                </Modal.Footer>
            </Modal>
            {/* Modal per conferma eliminazione portafoglio */}
            <Modal
                show={showDeletePortfolioModal}
                onHide={() => setShowDeletePortfolioModal(false)}
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>Conferma Eliminazione Portafoglio</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>Sei sicuro di voler eliminare il portafoglio <strong>{portfolio.name}</strong>?</p>
                    <p className="text-danger">
                        Questa azione eliminerà anche tutte le transazioni associate e non può essere annullata.
                    </p>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeletePortfolioModal(false)}>
                        Annulla
                    </Button>
                    <Button
                        variant="danger"
                        onClick={confirmDeletePortfolio}
                        disabled={deleteLoading}
                    >
                        {deleteLoading ? <Spinner as="span" animation="border" size="sm" /> : 'Elimina'}
                    </Button>
                </Modal.Footer>
            </Modal>

        </Container>
    );
}

export default Portfolio;
