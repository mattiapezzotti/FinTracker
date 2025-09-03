import { useState } from 'react';
import { setAuthCookie, setUserCookie } from '../utils/authUtils';
import { useNavigate } from 'react-router';
import { Button, Form, Container, Row, Col, InputGroup, Spinner, Alert } from 'react-bootstrap';
import { GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, getAuth } from 'firebase/auth';
import { Eye, EyeSlash, Google, EnvelopeFill, LockFill } from 'react-bootstrap-icons';

// Firebase Setup
const auth = getAuth();

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [errors, setErrors] = useState('');
  const [isLogging, setIsLogging] = useState(false);
  const navigate = useNavigate();

  // Funzione per login con email e password
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLogging(true);
    setErrors('');

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const token = await userCredential.user.getIdToken(true);
      setAuthCookie(token);
      setUserCookie(userCredential.user);
      setEmail('');
      setPassword('');
      navigate('/portafogli');
    } catch (error) {
      setErrors('Email o password errata');
      console.error(error);
    } finally {
      setIsLogging(false);
    }
  };

  // Login con Google
  const handleGoogleLogin = async () => {
    setErrors('');
    const provider = new GoogleAuthProvider();

    try {
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      const token = await user.getIdToken();
      const username = user.email.split('@')[0].replace(/\s+/g, '');
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nomeUtente: username, email: user.email, uid: user.uid }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(JSON.stringify(errorData));
      }

      setAuthCookie(token);
      setUserCookie(user);
      navigate('/portafogli');
    } catch (error) {
      console.error('Errore nel login:', error);
      setErrors(error.message);
    }
  };

  return (
    <Container className="d-flex justify-content-center align-items-center w-25">
      <Row className="w-100">
        <Col>
          <h2 className="text-center mb-3">Accedi</h2>

          {errors && <Alert variant="danger">{errors}</Alert>}

          <Form onSubmit={handleSubmit}>
            {/* Email */}
            <Form.Group className="mb-3" controlId="formEmail">
              <Form.Label>Email</Form.Label>
              <InputGroup>
                <InputGroup.Text className="opacity-50">
                  <EnvelopeFill />
                </InputGroup.Text>
                <Form.Control
                  type="email"
                  placeholder="Inserisci la tua email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </InputGroup>
            </Form.Group>

            {/* Password */}
            <Form.Group className="mb-3" controlId="formPassword">
              <Form.Label>Password</Form.Label>
              <InputGroup>
                <InputGroup.Text className="opacity-50">
                  <LockFill />
                </InputGroup.Text>
                <Form.Control
                  type={passwordVisible ? 'text' : 'password'}
                  placeholder="Inserisci la tua password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Button
                  variant="outline-secondary"
                  onClick={() => setPasswordVisible(!passwordVisible)}
                >
                  {passwordVisible ? <EyeSlash /> : <Eye />}
                </Button>
              </InputGroup>
            </Form.Group>

            {/* Link per la password dimenticata */}
            <div className="text-end mb-3">
              <Button variant="link" size="sm" onClick={() => navigate('/forgot-password')}>
                Password dimenticata?
              </Button>
            </div>

            {/* Pulsante di login */}
            <Button type="submit" className="w-100" disabled={isLogging}>
              {isLogging ? <Spinner as="span" animation="border" size="sm" /> : 'Accedi'}
            </Button>
          </Form>

          {/* Login con Google */}
          <Button variant="danger" className="w-100 mt-3" onClick={handleGoogleLogin}>
            <Google className="me-2" /> Accedi con Google
          </Button>

          {/* Registrazione */}
          <Container className="mt-3 d-flex justify-content-center align-items-center">
            Non hai un account?
            <Button variant="link" size="md" onClick={() => navigate('/registrati')}>
                Registrati
              </Button>
          </Container>
        </Col>
      </Row>
    </Container>
  );
};

export default Login;
