import { useEffect } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { socket } from './socket';
import useAuthStore from './store/useAuthStore';
import RainBackground from './components/RainBackground';
import Navbar from './components/Navbar';
import FriendsPanel from './components/FriendsPanel';
import GlobalChatBubble from './components/GlobalChatBubble';
import NudgeHome from './nudge/NudgeHome';
import StenoApp from './steno/StenoApp';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Signup from './pages/Signup';
import AdminDashboard from './pages/AdminDashboard';
import TestEngine from './pages/TestEngine';
import StudyRoom from './pages/StudyRoom';
import Profile from './pages/Profile';
import Leaderboard from './pages/Leaderboard';
import Settings from './pages/Settings';
import ChessLobby from './pages/ChessLobby';
import ChessRoom from './pages/ChessRoom';
import QuizDuel from './pages/QuizDuel';

const uploadDbModules = import.meta.glob('./pages/UploadDb.jsx', { eager: true });
const UploadDbPage = uploadDbModules['./pages/UploadDb.jsx']?.default || null;

function UploadDbMissing() {
  return (
    <main className="nudge-app min-h-screen flex items-center justify-center p-6 bg-[var(--background)] text-[var(--text-primary)]">
      <section className="max-w-md w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl p-8 text-center space-y-4">
        <div className="text-3xl font-extrabold">404</div>
        <p className="text-sm text-[var(--text-secondary)]">
          This one-time DB upload page has already been completed and deleted.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[var(--sage)] text-white text-sm font-bold"
        >
          Go to Nudge Home
        </Link>
      </section>
    </main>
  );
}

function App() {
  const location = useLocation();
  const user = useAuthStore(state => state.user);

  const isNudgeRoute = location.pathname === '/' || location.pathname === '/upload-db';
  const isTestUI = location.pathname.startsWith('/test') || location.pathname.startsWith('/review') || location.pathname.startsWith('/quiz-duel');
  const isStenoRoute = location.pathname.startsWith('/steno');
  const isAuth = location.pathname === '/login' || location.pathname === '/signup' || location.pathname === '/reset-password';
  const showUnmockedGlobalUI = !isNudgeRoute && !isTestUI && !isAuth && !isStenoRoute;

  useEffect(() => {
    document.body.classList.toggle('nudge-surface', isNudgeRoute);
    document.body.classList.toggle('unmocked-exam-ui', isTestUI);
    document.body.classList.toggle('steno-surface', isStenoRoute);
    document.body.classList.toggle('nudge-match', !isTestUI && !isNudgeRoute && !isStenoRoute);
    try {
      const savedTheme = localStorage.getItem('nudge_theme');
      if (isTestUI) {
        document.documentElement.removeAttribute('data-theme');
      } else if (savedTheme === 'deepsage') {
        document.documentElement.setAttribute('data-theme', 'deepsage');
      } else if (isNudgeRoute) {
        document.documentElement.setAttribute('data-theme', 'offwhite');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
    } catch {
      // Ignore storage errors
    }
  }, [isNudgeRoute, isTestUI, isStenoRoute]);

  useEffect(() => {
    if (user?.id) {
      socket.emit('authenticate', user.id);
    }
  }, [user]);

  return (
    <>
      {!isTestUI && !isNudgeRoute && !isStenoRoute && <RainBackground />}
      {showUnmockedGlobalUI && <Navbar />}

      {/* Global Friends & Chat System */}
      {user?.id && !isNudgeRoute && !isStenoRoute && (
        <>
          <GlobalChatBubble />
          <FriendsPanel />
        </>
      )}

      <Routes>
        <Route path="/" element={<NudgeHome />} />
        <Route path="/steno" element={<StenoApp />} />
        <Route path="/upload-db" element={UploadDbPage ? <UploadDbPage /> : <UploadDbMissing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/home" element={<Dashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/chess" element={<ChessLobby />} />
        <Route path="/chess/:roomId" element={<ChessRoom />} />
        <Route path="/quiz-duel" element={<QuizDuel />} />
        <Route path="/test/:sessionId" element={<TestEngine />} />
        <Route path="/test" element={<TestEngine />} />
        <Route path="/review/:resultId" element={<TestEngine />} />
        <Route path="/study-room/:groupId" element={<StudyRoom />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/:userId" element={<Profile />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </>
  );
}

export default App;
