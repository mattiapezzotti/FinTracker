import { Row, Col, Card, Table, Badge } from 'react-bootstrap';

const DemoSection = ({ demoData }) => {
  if (!demoData) return null;

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('it-IT', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <Row className="g-4">

      <Col lg={12}>
        <Card className="h-100 shadow-sm">
          <Card.Header>
            <h5 className="mb-0">Transazioni di esempio</h5>
          </Card.Header>
          <Card.Body className="p-0">
            <Table responsive striped hover className="mb-0">
              <thead className="table-dark">
                <tr>
                  <th>Asset</th>
                  <th>Data</th>
                  <th>Valore</th>
                  <th>Quantità</th>
                  <th>Prezzo unitario</th>
                </tr>
              </thead>
              <tbody>
                {demoData.transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>
                      <Badge bg="primary" className="px-2 py-1">
                        {transaction.asset}
                      </Badge>
                    </td>
                    <td className="text-muted">
                      {formatDate(transaction.timestamp)}
                    </td>
                    <td className="fw-bold">
                      {formatCurrency(transaction.value)}
                    </td>
                    <td>
                      {transaction.quantità?.toFixed(4) || '-'}
                    </td>
                    <td className="text-muted">
                      {transaction.valore_acquisto ?
                        formatCurrency(transaction.valore_acquisto) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
};

export default DemoSection;