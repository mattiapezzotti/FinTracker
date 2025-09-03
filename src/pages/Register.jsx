import { useState } from 'react';
import { Form, Button, Container, Alert, InputGroup } from 'react-bootstrap';
import { setAuthCookie } from '../utils/authUtils';
import { useNavigate } from 'react-router';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { Eye, EyeSlash, Google, EnvelopeFill, LockFill, PersonFill } from 'react-bootstrap-icons';

const auth = getAuth();
const Register = () => {
  const [nomeUtente, setNomeUtente] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setIsRegistering(true);

    if (password !== confirmPassword) {
      setErrors({ confirmPassword: 'Le password non corrispondono' });
      setIsRegistering(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nomeUtente, email, password }),
      });

      if (!response.ok) {
        const data = await response.json();
        setErrors(data);
        setIsRegistering(false);
        return;
      }

      setNomeUtente('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      navigate('/accedi');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrors({});
    const provider = new GoogleAuthProvider();

    try {
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      const username = user.email.split('@')[0].replace(/\s+/g, '');
      const token = await userCredential.user.getIdToken(true);
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nomeUtente: username, email: user.email, uid: user.uid }),
      });

      if (response.ok) {
        setAuthCookie(token);
        setAuthCookie(user);
        navigate('/portafogli');
      } else {
        const errorData = await response.json();
        setErrors(errorData);
      }
    } catch (error) {
      setErrors({ general: error.message });
    }
  };

  return (
    <Container className='w-25'>
      <h2 className='text-center mb-3'>Registrazione</h2>
      <Form onSubmit={handleSubmit}>
        <Form.Group className='mb-3'>
          <Form.Label>Username</Form.Label>
            <InputGroup>
              <InputGroup.Text className='opacity-50'>
                <PersonFill />
              </InputGroup.Text>
              <Form.Control
                type='text'
                value={nomeUtente}
                onChange={(e) => setNomeUtente(e.target.value)}
                required
              />
            </InputGroup>
          {errors.nomeUtente && <Alert variant='danger'>{errors.nomeUtente}</Alert>}
        </Form.Group>

        <Form.Group className='mb-3'>
          <Form.Label>Email</Form.Label>
            <InputGroup>
              <InputGroup.Text className='opacity-50'>
                <EnvelopeFill />
              </InputGroup.Text>
              <Form.Control
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </InputGroup>
          {errors.email && <Alert variant='danger'>{errors.email}</Alert>}
        </Form.Group>

        <Form.Group className='mb-3'>
          <Form.Label>Password</Form.Label>
          <InputGroup>
            <InputGroup.Text className='opacity-50'>
              <LockFill />
            </InputGroup.Text>
            <Form.Control
              type={passwordVisible ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button variant='outline-secondary' onClick={() => setPasswordVisible(!passwordVisible)}>
              {passwordVisible ? <EyeSlash /> : <Eye />}
            </Button>
          </InputGroup>
          {errors.password && <Alert variant='danger'>{errors.password}</Alert>}
        </Form.Group>

        <Form.Group className='mb-3'>
          <Form.Label>Conferma Password</Form.Label>
          <InputGroup>
            <InputGroup.Text className='opacity-50'>
              <LockFill />
            </InputGroup.Text>
            <Form.Control
              type={confirmPasswordVisible ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <Button variant='outline-secondary' onClick={() => setConfirmPasswordVisible(!confirmPasswordVisible)}>
              {confirmPasswordVisible ? <EyeSlash /> : <Eye />}
            </Button>
          </InputGroup>
          {errors.confirmPassword && <Alert variant='danger'>{errors.confirmPassword}</Alert>}
        </Form.Group>

        <Button type='submit' variant='primary' className='w-100' disabled={isRegistering}>
          {isRegistering ? 'Registrazione...' : 'Registrati'}
        </Button>

        <Button variant='danger' className='w-100 mt-3' onClick={handleGoogleLogin}>
          <Google className='me-2' /> Registrati con Google
        </Button>

        {errors.general && <Alert variant='danger' className='mt-3'>{errors.general}</Alert>}
      </Form>

      <Container className='mt-3 d-flex justify-content-center align-items-center'>
        Hai già un account?
        <Button variant='link' size='md' onClick={() => navigate('/accedi')}>
            Accedi
        </Button>
      </Container>

    </Container>
  );
};

export default Register;
