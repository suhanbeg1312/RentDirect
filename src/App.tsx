import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { TourModal } from './components/TourModal.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CalculatorPage } from './pages/CalculatorPage.tsx';
import { ComparePage } from './pages/ComparePage.tsx';
import { DashboardsPage } from './pages/DashboardsPage.tsx';
import { ExplorePage } from './pages/ExplorePage.tsx';
import { HowItWorksAboutPage } from './pages/HowItWorksAboutPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { MatchPage } from './pages/MatchPage.tsx';
import { MoveInPage } from './pages/MoveInPage.tsx';
import { PropertyDetailPage } from './pages/PropertyDetailPage.tsx';

function AppShell() {
  const { route, toast } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#0d0609] text-slate-900">
      <Navbar />

      <main className="flex-1">
        {route.name === 'home' && <LandingPage />}
        {route.name === 'explore' && (
          <ExplorePage
            initialQuery={route.query}
            initialCollegeId={route.collegeId}
            initialMaxBudget={route.maxBudget}
          />
        )}
        {route.name === 'match' && <MatchPage />}
        {route.name === 'property' && (
          <PropertyDetailPage propertyId={route.propertyId} />
        )}
        {route.name === 'compare' && <ComparePage />}
        {route.name === 'calculator' && (
          <CalculatorPage initialPropertyId={route.propertyId} />
        )}
        {route.name === 'move-in' && (
          <MoveInPage
            initialPropertyId={route.propertyId}
            shareToken={route.shareToken}
          />
        )}
        {route.name === 'how-it-works' && (
          <HowItWorksAboutPage mode="how-it-works" />
        )}
        {route.name === 'about' && <HowItWorksAboutPage mode="about" />}
        {route.name === 'auth' && (
          <AuthPage
            initialMode={route.mode}
            defaultRole={route.defaultRole}
          />
        )}
        {route.name === 'dashboard' && (
          <DashboardsPage initialTab={route.tab} />
        )}
      </main>

      <Footer />
      <TourModal />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 text-xs font-medium text-[#fff6f8] bg-[#29101b] border border-[#5e2239] rounded-lg shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
