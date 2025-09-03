import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { Card } from 'react-bootstrap';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A28EFF', '#FF6F91', '#845EC2'];

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const { name, value } = payload[0];
    return (
      <div className="custom-tooltip bg-light p-2 border rounded">
        <strong>{name}</strong>: ${value.toFixed(2)}
      </div>
    );
  }
  return null;
};

const PortfolioPieChart = ({ transazioni, prezziAttuali }) => {
  const [hiddenAssets, setHiddenAssets] = useState(new Set());
  const [showLabels, setShowLabels] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowLabels(true), 500);
    return () => clearTimeout(timer);
  }, []);

  if (!transazioni || transazioni.length === 0 || Object.keys(prezziAttuali).length === 0) return null;

  const aggregato = {};

  transazioni.forEach(t => {
    const prezzo = prezziAttuali[t.asset];
    if (!prezzo || !t.quantità) return;
    const valore = t.quantità * prezzo;
    aggregato[t.asset] = (aggregato[t.asset] || 0) + valore;
  });

  const rawData = Object.entries(aggregato).map(([asset, valore]) => ({
    name: asset,
    value: valore,
  }));

  const colorMap = rawData.reduce((map, entry, index) => {
    map[entry.name] = COLORS[index % COLORS.length];
    return map;
  }, {});

  const filteredData = rawData.filter(d => !hiddenAssets.has(d.name));

  return (
    <Card className="my-4">
      <Card.Body>
        <Card.Title className="text-center mb-2">Composizione del Portafoglio</Card.Title>
        <div className="d-flex justify-content-center">
          <PieChart width={700} height={450} margin={{ top: 10, right: 150, bottom: 30, left: 150 }}>
            <Pie
              data={filteredData}
              cx="50%"
              cy="50%"
              outerRadius={130}
              fill="#8884d8"
              dataKey="value"
              labelLine={showLabels}
              label={showLabels ? ({ name, value, percent }) => `${name}: $${value.toFixed(2)} (${(percent * 100).toFixed(1)}%)` : false}
            >
              {filteredData.map((entry) => (
                <Cell key={`cell-${entry.name}`} fill={colorMap[entry.name]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              payload={rawData.map((entry) => ({
                value: entry.name,
                type: 'square',
                id: entry.name,
                color: colorMap[entry.name]
              }))}
              onClick={(e) => {
                const name = e.id;
                setHiddenAssets(prev => {
                  const updated = new Set(prev);
                  if (updated.has(name)) {
                    updated.delete(name);
                  } else {
                    updated.add(name);
                  }
                  return updated;
                });
              }}
            />
          </PieChart>
        </div>
      </Card.Body>
    </Card>
  );
};

export default PortfolioPieChart;

