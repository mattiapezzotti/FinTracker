import { useState, useEffect } from 'react';
import { Form, Button, Container, Alert, InputGroup, Spinner } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router';
import { LockFill, Eye, EyeSlash } from 'react-bootstrap-icons';

/**
 * Componente per il reset effettivo della password
 */
const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const navigate = useNavigate();

  // Primo effetto: controllo dei parametri e reindirizzamento immediato se necessario
  useEffect(() => {
    console.log('Reset password - URL params:', Object.fromEntries(searchParams.entries()));

    // Estraggo i parametri dall'URL
    const mode = searchParams.get('mode');
    const token = searchParams.get('token');
    const continueUrl = searchParams.get('continueUrl');

    // Se è stata completata l'operazione su Firebase, reindirizza subito
    if ((mode === 'resetPassword' && !token) || continueUrl) {
      console.log('Reindirizzamento a /accedi - Processo completato');
      navigate('/accedi', { replace: true });
      return;
    }

    // Se ho un token valido, procedo
    if (token) {
      // Recupera l'email dall'URL se disponibile
      const email = searchParams.get('email');
      if (email) {
        setUserEmail(email);
      }
      setIsLoading(false);
    } else {
      // In tutti gli altri casi, reindirizza alla pagina di login
      navigate('/accedi', { replace: true });
      return;
    }
  }, [searchParams, navigate]);

  // Gestione submit form
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError('Le password non corrispondono');
      return;
    }

    setError(null);
    setIsResetting(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Si è verificato un errore durante il reset della password');
      }

      setSuccess(true);
      setTimeout(() => navigate('/accedi'), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsResetting(false);
    }
  };

  // Torna alla pagina di login
  const goToLogin = () => navigate('/accedi');

  // Caso di successo
  if (success) {
    return (
      <Container className="py-5 text-center" style={{ maxWidth: '500px' }}>
        <Alert variant="success">
          <Alert.Heading>Password reimpostata!</Alert.Heading>
          <p>La tua password è stata reimpostata con successo.</p>
        </Alert>
        <Button variant="primary" onClick={goToLogin}>
          Vai alla pagina di accesso
        </Button>
      </Container>
    );
  }

  // Form di reset password
  return (
    <Container className="py-5" style={{ maxWidth: '500px' }}>
      <h2 className="text-center mb-4">Reimposta la password</h2>

      {error && (
        <Alert variant="danger">
          <Alert.Heading>Si è verificato un errore</Alert.Heading>
          <p>{error}</p>
          <Button
            variant="outline-danger"
            onClick={() => navigate('/forgot-password')}
            className="mt-2"
          >
            Richiedi un nuovo link
          </Button>
        </Alert>
      )}

      {!error && !isLoading && (
        <>
          <p className="text-center mb-4">
            {userEmail && (
              <>Crea una nuova password per <strong>{userEmail}</strong></>
            )}
          </p>

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Nuova password</Form.Label>
              <InputGroup>
                <InputGroup.Text><LockFill /></InputGroup.Text>
                <Form.Control
                  type={passwordVisible ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  disabled={isResetting}
                />
                <Button
                  variant="outline-secondary"
                  onClick={() => setPasswordVisible(!passwordVisible)}
                >
                  {passwordVisible ? <EyeSlash /> : <Eye />}
                </Button>
              </InputGroup>
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label>Conferma password</Form.Label>
              <InputGroup>
                <InputGroup.Text><LockFill /></InputGroup.Text>
                <Form.Control
                  type={confirmPasswordVisible ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={isResetting}
                />
                <Button
                  variant="outline-secondary"
                  onClick={() => setConfirmPasswordVisible(!confirmPasswordVisible)}
                >
                  {confirmPasswordVisible ? <EyeSlash /> : <Eye />}
                </Button>
              </InputGroup>
            </Form.Group>

            <Button
              variant="primary"
              type="submit"
              className="w-100"
              disabled={isResetting}
            >
              {isResetting ? 'Reimpostazione in corso...' : 'Reimposta password'}
            </Button>
          </Form>
        </>
      )}

      {isLoading && (
        <div className="text-center">
          <Spinner animation="border" />
          <p className="mt-3">Caricamento in corso...</p>
        </div>
      )}
    </Container>
  );
};

export default ResetPassword;