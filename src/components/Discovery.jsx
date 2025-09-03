import { useState } from 'react';
import { Form, Button, InputGroup } from 'react-bootstrap';

function Discovery() {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim() === '') {
      return;
    }
    const yahooFinanceUrl = `https://finance.yahoo.com/quote/${encodeURIComponent(query.trim())}`;
    window.open(yahooFinanceUrl, '_blank'); //
    setQuery(''); //
  };

  return (
    <Form onSubmit={handleSubmit}>
      <InputGroup>
        <Form.Control
          type="text"
          placeholder="Cerca su Yahoo Finance"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ minWidth: '200px' }}
        />
        <Button type="submit" variant="primary" disabled={!query.trim()}>
          Cerca
        </Button>
      </InputGroup>
    </Form>
  );
}

export default Discovery;
