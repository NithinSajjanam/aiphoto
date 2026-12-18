import { useEffect, useState } from 'react';
import { AnalyzeWorkspace } from './components/AnalyzeWorkspace';
import { CompareWorkspace } from './components/CompareWorkspace';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Methodology } from './components/Methodology';
import { SetupBanner } from './components/SetupBanner';
import { getHealth } from './services/api';
import type { HealthResponse } from './types/analysis';
import type { WorkspaceMode } from './types/ui';

export default function App() {
  const [mode, setMode] = useState<WorkspaceMode>('analyze');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [healthLoading, setHealthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getHealth()
      .then((data) => {
        if (!active) return;
        setHealth(data);
        setHealthError(false);
      })
      .catch(() => {
        if (!active) return;
        setHealth(null);
        setHealthError(true);
      })
      .finally(() => {
        if (active) setHealthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-background min-h-screen overflow-x-hidden text-ink">
      <Header mode={mode} onModeChange={setMode} />

      <Hero />

      <main id="workspace" className="relative mx-auto max-w-7xl px-5 pb-4 sm:px-8">
        <SetupBanner health={health} healthError={healthError} loading={healthLoading} />

        {/* Both workspaces stay mounted so a photo or result is not lost when switching tabs. */}
        <div hidden={mode !== 'analyze'}>
          <AnalyzeWorkspace />
        </div>
        <div hidden={mode !== 'compare'}>
          <CompareWorkspace />
        </div>
      </main>

      <Methodology factors={health?.factors ?? []} />
      <Footer />
    </div>
  );
}
