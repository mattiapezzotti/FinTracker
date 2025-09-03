import { useState } from 'react';
import { Form, Button, Container, Alert, InputGroup, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router';
import { EnvelopeFill } from 'react-bootstrap-icons';
import { getAuth, sendPasswordResetEmail } from 'firebase/auth';

/**
 * Componente per la richiesta di reset della password
 * Mostra un form per inserire l'email e richiedere il link di reset
 */
const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();



  // Nel componente ForgotPassword:
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const auth = getAuth();
      await sendPasswordResetEmail(auth, email, {
        url: window.location.origin + '/reset-password',
        handleCodeInApp: true
      });

      setSuccess(true);
    } catch (err) {
      console.error('Errore durante la richiesta di reset:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container className="py-5" style={{ maxWidth: '500px' }}>
      <h2 className="text-center mb-4">Password dimenticata</h2>

      {/* Avviso per gli utenti Google */}
      <Alert variant="info" className="mb-4">
        <Alert.Heading as="h5">Account Google</Alert.Heading>
        <p>
          Se hai effettuato l'accesso con Google non puoi utilizzare questa funzionalità.
          Per reimpostare la password del tuo account Google, visita
          <a
            href="https://accounts.google.com/signin/recovery"
            target="_blank"
            rel="noopener noreferrer"
            className="mx-1"
          >
            l'assistenza account Google
          </a>.
        </p>
      </Alert>

      {success ? (
        <div className="text-center">
          <Alert variant="success">
            <Alert.Heading>Email inviata!</Alert.Heading>
            <p>
              Abbiamo inviato un'email con le istruzioni per reimpostare la tua password.
              Controlla la tua casella di posta e segui le istruzioni per completare il reset.
            </p>
          </Alert>
          <Button
            variant="primary"
            onClick={() => navigate('/accedi')}
            className="mt-3"
          >
            Torna alla pagina di accesso
          </Button>
        </div>
      ) : (
        <>
          <p className="text-center mb-4">
            Inserisci la tua email e ti invieremo un link per reimpostare la password.
          </p>

          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-4">
              <Form.Label>Email</Form.Label>
              <InputGroup>
                <InputGroup.Text className="opacity-50">
                  <EnvelopeFill />
                </InputGroup.Text>
                <Form.Control
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="La tua email"
                  required
                  disabled={isLoading}
                />
              </InputGroup>
            </Form.Group>

            <div className="d-grid">
              <Button
                variant="primary"
                type="submit"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Spinner as="span" animation="border" size="sm" className="me-2" />
                    Invio in corso...
                  </>
                ) : (
                  'Invia istruzioni di reset'
                )}
              </Button>
            </div>

            <div className="text-center mt-3">
              <Button
                variant="link"
                onClick={() => navigate('/accedi')}
                disabled={isLoading}
              >
                Torna alla pagina di accesso
              </Button>
            </div>
          </Form>
        </>
      )}
    </Container>
  );
};

export default ForgotPassword;