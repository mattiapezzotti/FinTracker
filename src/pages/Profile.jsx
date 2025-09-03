import { useState, useEffect } from 'react';
import { Container, Card, Row, Col, Spinner, Alert, Button, Form, InputGroup, Tabs, Tab, Image, Modal } from 'react-bootstrap';
import { fetchCurrentUser, isGoogleAccount, changeUserPassword, getLoggedUserData, deleteUserAccount } from '../utils/authUtils';
import { LockFill, PersonFill, EnvelopeFill, EyeFill, EyeSlashFill, Google, ExclamationCircleFill } from 'react-bootstrap-icons';

/**
 * Componente per la visualizzazione e gestione del profilo utente
 */
const Profile = () => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('info');
  const [isGoogle, setIsGoogle] = useState(false);
  const [userDisplayName, setUserDisplayName] = useState('');

  // Stati per il form di cambio password
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPasswordVisible, setNewPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordError, setPasswordError] = useState(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Stati per l'eliminazione account
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletePasswordVisible, setDeletePasswordVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Caricamento dati utente
  useEffect(() => {
    const getUserData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Ottengo l'ID utente corrente
        const userId = await fetchCurrentUser();

        if (!userId) {
          throw new Error('Utente non autenticato');
        }

        // Controllo se è un account Google
        const googleAccount = isGoogleAccount();
        setIsGoogle(googleAccount);

        // Ottengo il nome utente visualizzato nella navbar
        const navbarUsernameElement = document.querySelector('.dropdown-toggle span:last-child');
        if (navbarUsernameElement) {
          setUserDisplayName(navbarUsernameElement.textContent.trim());
        } else {
          // Fallback: prendo l'email e uso la parte prima della @
          const emailElement = document.querySelector('button[aria-label="userimage"] + span');
          if (emailElement) {
            const email = emailElement.textContent.trim();
            const username = email.split('@')[0];
            setUserDisplayName(username);
          }
        }

        const userData = getLoggedUserData();
        setUserData(userData);

        // Se non sono riuscito a ottenere il nome dalla navbar, provo a usare l'email dal database
        if (!userDisplayName && userData && userData.displayName) {
          const emailUsername = userData.displayName;
          setUserDisplayName(emailUsername);
        }

      } catch (err) {
        console.error('Errore:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    getUserData();
  }, []);

  // Gestione cambio password
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError(null);

    // Verifico che le nuove password corrispondano
    if (newPassword !== confirmPassword) {
      setPasswordError('Le nuove password non corrispondono');
      return;
    }

    setIsSubmitting(true);

    try {
      await changeUserPassword(newPassword);

      // Reset del form e mostro messaggio di successo
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(true);

    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Gestione eliminazione account
  const handleDeleteAccount = async () => {
    setDeleteError(null);

    // Per account non Google verifico che la password sia stata inserita
    if (!isGoogle && !deletePassword) {
      setDeleteError('Inserisci la password per confermare l\'eliminazione');
      return;
    }

    setIsDeleting(true);

    try {
      // Per account Google non è necessaria alcuna password
      // Per account standard la password è necessaria
      await deleteUserAccount(isGoogle ? '' : deletePassword);

      // Se si arriva a questo punto, l'operazione è avvenuta con successo
      // La funzione deleteUserAccount si occupa già del reindirizzamento

      // Per sicurezza aggiungo un reindirizzamento dopo un timeout
      setTimeout(() => {
        window.location.href = '/accedi';
      }, 1000);
    } catch (err) {
      console.error('Errore durante l\'eliminazione:', err);

      if (err.message === 'auth/wrong-password' ||
          err.message === 'auth/invalid-credential' ||
          err.message.includes('wrong-password') ||
          err.message.includes('invalid-credential')) {
        setDeleteError('Password non corretta. Riprova.');
      } else if (err.message.startsWith('Firebase') || err.message.includes('auth/')) {

        setDeleteError('Password non corretta. Riprova.');
      } else {
        setDeleteError(err.message);
      }

      setIsDeleting(false);
    }
  };

  // Calcolo la forza della password
  const getPasswordStrength = (password) => {
    if (!password) return '';

    let strength = 0;
    if (password.length >= 8) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[a-z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;

    if (strength <= 2) return 'weak';
    if (strength <= 3) return 'medium';
    if (strength <= 4) return 'strong';
    return 'very-strong';
  };

  const passwordStrength = getPasswordStrength(newPassword);

  // Ottengo l'username da visualizzare, dando la priorità al nome dalla navbar
  const displayUsername = userDisplayName || (userData?.email ? userData.email.split('@')[0] : userData?.username || 'Utente');

  if (loading) {
    return (
      <Container className="text-center my-5">
        <Spinner animation="border" data-testid="loading-spinner" />
        <p>Caricamento profilo...</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="text-center my-5">
        <div className="alert alert-danger">
          <h4>Si è verificato un errore</h4>
          <p>{error}</p>
          <Button variant="primary" onClick={() => window.location.href = '/portafogli'}>
            Torna alla dashboard
          </Button>
        </div>
      </Container>
    );
  }

  // Helper per formattare la data in modo leggibile
  const formatDate = (unixdate) => {
    try {
      var date = new Date(unixdate * 1).toLocaleDateString('it-IT');
      return date;
    } catch (err) {
      console.error('Errore nella formattazione della data:', err);
      return 'Data non disponibile';
    }
  };

  return (
    <Container className="my-5">
      <h1 className="text-center mb-4">Il tuo profilo</h1>

      <Container className="text-center">
        {userData.photoURL ? (
          <Image
            src={userData.photoURL}
            style={{ width: '150px', height: '150px' }}
            alt="User profile"
            referrerPolicy="no-referrer"
            thumbnail
            className="mb-3 d-block mx-auto"
          />
        ) : (
          <div className="mb-3" style={{ fontSize: '64px' }}>👤</div>
        )}
      </Container>

      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h4 className="my-1">
                <PersonFill className="me-2" />
                {displayUsername}
              </h4>
            </Card.Header>

            <Tabs
              activeKey={activeTab}
              onSelect={(k) => setActiveTab(k)}
              className="mb-3"
              fill
            >
              <Tab eventKey="info" title="Informazioni">
                <Card.Body>
                  <Row className="mb-3">
                    <Col xs={4} className="text-muted">Username:</Col>
                    <Col xs={8} className="font-weight-bold">{displayUsername}</Col>
                  </Row>

                  <Row className="mb-3">
                    <Col xs={4} className="text-muted">Email:</Col>
                    <Col xs={8}>
                      <EnvelopeFill className="me-2 text-primary" />
                      {userData?.email || 'N/A'}
                    </Col>
                  </Row>

                  <Row className="mb-3">
                    <Col xs={4} className="text-muted">Data iscrizione:</Col>
                    <Col xs={8}>
                      {userData?.createdAt ? formatDate(userData.createdAt) : 'Data non disponibile'}
                    </Col>
                  </Row>

                  <Row className="mb-3">
                    <Col xs={4} className="text-muted">Tipo account:</Col>
                    <Col xs={8}>
                      {isGoogle ? (
                        <><Google className="me-2 text-danger" /> Account Google</>
                      ) : (
                        <>Account standard</>
                      )}
                    </Col>
                  </Row>
                </Card.Body>
              </Tab>

              <Tab eventKey="password" title="Cambio password">
                <Card.Body>
                  {isGoogle ? (
                    <Alert variant="info">
                      <Alert.Heading className="h5">Account Google</Alert.Heading>
                      <p className="mb-0">
                        Il tuo account è gestito da Google. Per modificare la password vai nelle impostazioni del tuo account Google.
                      </p>
                      <div className="d-grid gap-2 mt-3">
                        <Button
                          variant="outline-primary"
                          href="https://myaccount.google.com/security"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Vai alle impostazioni Google
                        </Button>
                      </div>
                    </Alert>
                  ) : passwordSuccess ? (
                    <Alert variant="success">
                      <Alert.Heading>Password aggiornata!</Alert.Heading>
                      <p>La tua password è stata cambiata con successo.</p>
                      <div className="d-grid gap-2 mt-3">
                        <Button
                          variant="outline-success"
                          onClick={() => setActiveTab('info')}
                        >
                          Torna alle informazioni profilo
                        </Button>
                      </div>
                    </Alert>
                  ) : (
                    <Form onSubmit={handlePasswordSubmit}>
                      {passwordError && <Alert variant="danger">{passwordError}</Alert>}

                      <p>Inserisci la nuova password per il tuo account.</p>

                      <Form.Group className="mb-3">
                        <Form.Label>Nuova password</Form.Label>
                        <InputGroup>
                          <InputGroup.Text className="opacity-50">
                            <LockFill />
                          </InputGroup.Text>
                          <Form.Control
                            type={newPasswordVisible ? 'text' : 'password'}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Inserisci la nuova password"
                            required
                            minLength={6}
                            disabled={isSubmitting}
                          />
                          <Button
                            variant="outline-secondary"
                            onClick={() => setNewPasswordVisible(!newPasswordVisible)}
                            aria-label="Mostra/nascondi nuova password"
                          >
                            {newPasswordVisible ? <EyeSlashFill /> : <EyeFill />}
                          </Button>
                        </InputGroup>

                        {newPassword && (
                          <>
                            <div className={`password-strength-meter strength-${passwordStrength} mt-2`}></div>
                            <div className="password-requirements">
                              <p className="mb-1">La password deve contenere:</p>
                              <ul>
                                <li className={newPassword.length >= 6 ? 'text-success' : 'text-muted'}>
                                  Almeno 6 caratteri
                                </li>
                                <li className={/[A-Z]/.test(newPassword) ? 'text-success' : 'text-muted'}>
                                  Almeno una lettera maiuscola
                                </li>
                                <li className={/[a-z]/.test(newPassword) ? 'text-success' : 'text-muted'}>
                                  Almeno una lettera minuscola
                                </li>
                                <li className={/[0-9]/.test(newPassword) ? 'text-success' : 'text-muted'}>
                                  Almeno un numero
                                </li>
                              </ul>
                            </div>
                          </>
                        )}
                      </Form.Group>

                      <Form.Group className="mb-4">
                        <Form.Label>Conferma nuova password</Form.Label>
                        <InputGroup>
                          <InputGroup.Text className="opacity-50">
                            <LockFill />
                          </InputGroup.Text>
                          <Form.Control
                            type={confirmPasswordVisible ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Conferma la nuova password"
                            required
                            disabled={isSubmitting}
                          />
                          <Button
                            variant="outline-secondary"
                            onClick={() => setConfirmPasswordVisible(!confirmPasswordVisible)}
                            aria-label="Mostra/nascondi conferma password"
                          >
                            {confirmPasswordVisible ? <EyeSlashFill /> : <EyeFill />}
                          </Button>
                        </InputGroup>
                        {newPassword && confirmPassword && newPassword !== confirmPassword && (
                          <Form.Text className="text-danger">
                            Le password non corrispondono
                          </Form.Text>
                        )}
                      </Form.Group>

                      <div className="d-grid gap-2">
                        <Button
                          variant="primary"
                          type="submit"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? (
                            <>
                              <Spinner as="span" animation="border" size="sm" className="me-2" />
                              Aggiornamento in corso...
                            </>
                          ) : (
                            'Cambia password'
                          )}
                        </Button>
                      </div>
                    </Form>
                  )}
                </Card.Body>
              </Tab>

              <Tab eventKey="delete" title={
                <span className="text-danger">
                  <ExclamationCircleFill className="me-1" />
                  Elimina account
                </span>
              }>
                <Card.Body>
                  <Alert variant="danger">
                    <Alert.Heading>Elimina account</Alert.Heading>
                    <p>Questa azione è <strong>irreversibile</strong>. L'eliminazione comporterà la rimozione permanente di tutti i tuoi dati, inclusi:</p>
                    <ul>
                      <li>tutti i tuoi portafogli</li>
                      <li>tutte le tue transazioni</li>
                      <li>tutte le tue preferenze e impostazioni</li>
                    </ul>
                    <p>Una volta eliminate non sarà possibile recuperare nessuna delle informazioni sopra elencate.</p>
                  </Alert>

                  {isGoogle ? (
                    <>
                      <Alert variant="warning">
                        <Alert.Heading>Account Google</Alert.Heading>
                        <p>
                          Il tuo account è gestito da Google. Puoi eliminare tutti i tuoi dati da FinTracker,
                          ma per gestire il tuo account Google dovrai accedere alle impostazioni di Google.
                        </p>
                      </Alert>
                      <Button
                        variant="danger"
                        onClick={() => setShowDeleteModal(true)}
                        className="d-block mx-auto"
                      >
                        Elimina i miei dati
                      </Button>
                    </>
                  ) : (
                    <>
                      <p className="mb-3">
                        Per confermare l'eliminazione inserisci la tua password e clicca sul pulsante "Elimina il mio account".
                      </p>

                      <Button
                        variant="danger"
                        onClick={() => setShowDeleteModal(true)}
                        className="d-block mx-auto"
                      >
                        Elimina il mio account
                      </Button>
                    </>
                  )}

                  {/* Modal di conferma eliminazione */}
                  <Modal
                    show={showDeleteModal}
                    onHide={() => {
                      setShowDeleteModal(false);
                      setDeletePassword('');
                      setDeleteError(null);
                    }}
                    centered
                  >
                    <Modal.Header closeButton>
                      <Modal.Title className="text-danger">
                        <ExclamationCircleFill className="me-2" />
                        {isGoogle ? 'Conferma eliminazione dati' : 'Conferma eliminazione account'}
                      </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                      <p>
                        {isGoogle
                          ? 'Stai per eliminare definitivamente tutti i tuoi dati da FinTracker. Questa azione non può essere annullata.'
                          : 'Stai per eliminare definitivamente il tuo account. Questa azione non può essere annullata.'}
                      </p>

                      {!isGoogle && (
                        <Form>
                          <Form.Group className="mb-3">
                            <Form.Label>Inserisci la tua password per confermare</Form.Label>
                            <InputGroup>
                              <InputGroup.Text className="opacity-50">
                                <LockFill />
                              </InputGroup.Text>
                              <Form.Control
                                type={deletePasswordVisible ? 'text' : 'password'}
                                value={deletePassword}
                                onChange={(e) => setDeletePassword(e.target.value)}
                                placeholder="Inserisci la tua password"
                                required
                                disabled={isDeleting}
                              />
                              <Button
                                variant="outline-secondary"
                                onClick={() => setDeletePasswordVisible(!deletePasswordVisible)}
                                disabled={isDeleting}
                              >
                                {deletePasswordVisible ? <EyeSlashFill /> : <EyeFill />}
                              </Button>
                            </InputGroup>
                          </Form.Group>
                        </Form>
                      )}

                      {deleteError && (
                        <Alert variant="danger" className="mt-3">
                          {deleteError}
                        </Alert>
                      )}
                    </Modal.Body>
                    <Modal.Footer>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setShowDeleteModal(false);
                          setDeletePassword('');
                          setDeleteError(null);
                        }}
                        disabled={isDeleting}
                      >
                        Annulla
                      </Button>
                      <Button
                        variant="danger"
                        onClick={handleDeleteAccount}
                        disabled={isDeleting}
                      >
                        {isDeleting ? (
                          <>
                            <Spinner as="span" animation="border" size="sm" className="me-2" />
                            {isGoogle ? 'Eliminazione dati in corso...' : 'Eliminazione in corso...'}
                          </>
                        ) : (
                          isGoogle ? 'Elimina definitivamente i miei dati' : 'Elimina definitivamente'
                        )}
                      </Button>
                    </Modal.Footer>
                  </Modal>
                </Card.Body>
              </Tab>
            </Tabs>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Profile;