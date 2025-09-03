import { useEffect, useState } from 'react';
import { Button } from 'react-bootstrap';
import { BrightnessHighFill, MoonFill } from 'react-bootstrap-icons';

const ThemeToggle = () => {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    const theme = darkMode ? 'dark' : 'light';
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('theme', theme);
  }, [darkMode]);

  return (
      <Button
        id="theme-switch"
        variant="trasparente"
        checked={darkMode}
        onClick={() => setDarkMode(!darkMode)}
      >
        {darkMode ? <MoonFill className="h4" data-testid="moon-icon" /> : <BrightnessHighFill className="h4" data-testid="sun-icon" />}
      </Button>
  );
};

export default ThemeToggle;
