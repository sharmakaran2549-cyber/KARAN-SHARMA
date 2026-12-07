import { useState, useEffect } from 'react';
import { Shell } from '@/components/Shell';
import type { PageKey } from '@/lib/nav';
import { DashboardPage } from '@/pages/DashboardPage';
import { ScannerPage } from '@/pages/ScannerPage';
import { LabPage } from '@/pages/LabPage';
import { BenchmarkPage } from '@/pages/BenchmarkPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { LibraryPage } from '@/pages/LibraryPage';
import { SettingsPage } from '@/pages/SettingsPage';

function App() {
  const [page, setPage] = useState<PageKey>(() => {
    const hash = window.location.hash.replace('#', '');
    return (['dashboard', 'scanner', 'lab', 'benchmark', 'reports', 'library', 'settings'].includes(hash)
      ? hash
      : 'dashboard') as PageKey;
  });

  useEffect(() => {
    window.location.hash = page;
    window.scrollTo(0, 0);
  }, [page]);

  return (
    <Shell page={page} onNavigate={setPage}>
      {page === 'dashboard' && <DashboardPage />}
      {page === 'scanner' && <ScannerPage />}
      {page === 'lab' && <LabPage />}
      {page === 'benchmark' && <BenchmarkPage />}
      {page === 'reports' && <ReportsPage />}
      {page === 'library' && <LibraryPage />}
      {page === 'settings' && <SettingsPage />}
    </Shell>
  );
}

export default App;
