import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import BroadcasterPage from './pages/BroadcasterPage';
import ViewerPage from './pages/ViewerPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/broadcast" element={<BroadcasterPage />} />
        <Route path="/watch/:roomId" element={<ViewerPage />} />
        <Route
          path="/"
          element={
            <div style={{ padding: '24px' }}>
              <h1>Livestream</h1>
              <Link to="/broadcast">
                <button>Start Broadcasting</button>
              </Link>
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
