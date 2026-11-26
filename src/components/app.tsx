import React, { useEffect } from 'react';
import { useState } from 'react';
import Homepage from './homepage';
import About from './about';

function App() {
  const [currentPage, setCurrentPage] = useState<string>('home');

  useEffect(() => {
    // Always dark theme
    document.documentElement.classList.add('dark');
  }, []);

  const handleNavigation = (page: string) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  return (
    <div className="App">
      {currentPage === 'home' && (
        <Homepage onNavigate={handleNavigation} />
      )}
      {currentPage === 'about' && (
        <About onNavigate={handleNavigation} />
      )}
    </div>
  );
}

export default App;
