import { useCallback, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Splash from './components/Splash.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Alerts from './pages/Alerts.jsx';
import AlertDetail from './pages/AlertDetail.jsx';
import Scans from './pages/Scans.jsx';
import Decoys from './pages/Decoys.jsx';

export default function App() {
  const [splash, setSplash] = useState(true);
  const done = useCallback(() => setSplash(false), []);

  if (splash) return <Splash onDone={done} />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/alerts/:id" element={<AlertDetail />} />
        <Route path="/scans" element={<Scans />} />
        <Route path="/decoys" element={<Decoys />} />
      </Route>
    </Routes>
  );
}
