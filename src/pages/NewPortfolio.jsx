import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { fetchCurrentUser } from '../utils/authUtils';
import { Button, Form, Container, Stack, Spinner} from 'react-bootstrap';
import { ArrowLeft } from 'react-bootstrap-icons';

const NewPortfolio = () => {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (name.trim() === '') {
      window.alert('Il nome del portafoglio non può essere vuoto!');
      return;
    }

    setLoading(true);

    const currentUser = await fetchCurrentUser();
    if (currentUser) {

      const newPortafoglio = { name: name };

      try {
        await fetch('/api/users/' + currentUser + '/portfolios', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newPortafoglio)
        });

        setName('');

        navigate('/portafogli');
      } catch (error) {
        console.log('errore');
        console.log(error);
      }
    }
  };

  return (
    <Container>
      <Stack gap={2}>
      <div>
        <h1> Crea Nuovo Portafoglio </h1>
      </div>

      <Container>
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3" controlId="formBasicEmail">
            <Form.Label>Nome Portafoglio</Form.Label>
            <Form.Control
              type="text"
              placeholder="Il Mio Portafoglio"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Form.Group>
          <Button type="submit" disabled={loading}>
              {loading ? <Spinner as="span" animation="border" size="sm" role="status" /> : 'Crea Portafoglio'}
            </Button>
        </Form>
      </Container>

      <Container>
        <Link to="/portafogli" className="fs-5" style={{ textDecoration: 'none'}}>
          <ArrowLeft />
          Torna alla lista portafogli
        </Link>
      </Container>

      </Stack>
    </Container>
  );
};

export default NewPortfolio;