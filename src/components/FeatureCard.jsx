import { Card } from 'react-bootstrap';
import { PiggyBankFill } from 'react-bootstrap-icons';

const FeatureCard = ({ feature, Icon = PiggyBankFill }) => {
  return (
    <Card className="h-100 shadow-sm border-0 hover-shadow">
      <Card.Body className="d-flex flex-column text-center p-4">
        <div className="mb-3">
          <div
            className="rounded-circle bg-primary bg-opacity-10 d-inline-flex align-items-center justify-content-center"
            style={{ width: '80px', height: '80px' }}
          >
            <Icon size={32} className="text-primary" />
          </div>
        </div>

        <Card.Title as="h4" className="mb-3 fw-bold">
          {feature.name}
        </Card.Title>

        <Card.Text className="text-muted flex-grow-1">
          {feature.description}
        </Card.Text>
      </Card.Body>
    </Card>
  );
};

export default FeatureCard;