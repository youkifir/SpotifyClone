import { useEffect, useRef, useState } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Player from './components/Player'
import RightPanel, { type RightPanelView } from './components/RightPanel'
import Home from './pages/Home'
import AlbumPage from './pages/AlbumPage'
import AuthPage from './pages/AuthPage'
import AdminPanel from './pages/AdminPanel'
import ProfilePage from './pages/ProfilePage'
import ArtistPage from './pages/ArtistPage'
import MusicianPage from './pages/MusicianPage'
import SearchPage from './pages/SearchPage'
import { PlayerContextProvider } from './context/PlayerContext'
import { NotificationProvider } from './context/NotificationContext'
import { useAuth } from './context/AuthContext'
import { Sidebar } from './components/Sidebar'
import PlaylistPage from './pages/PlaylistPage'
import { FullScreenPlayer } from './components/FullScreenPlayer'

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  // На широкому екрані панель «Зараз грає» відкрита одразу
  const [panel, setPanel] = useState<RightPanelView | null>(() => (window.innerWidth >= 1280 ? 'now' : null))
  const { token, loading } = useAuth()
  const { pathname } = useLocation()
  const contentRef = useRef<HTMLDivElement>(null)

  // Нова сторінка відкривається згори
  useEffect(() => { contentRef.current?.scrollTo(0, 0) }, [pathname])

  if (loading) {
    return (
      <div className="h-screen bg-black flex items-center justify-center text-white font-bold text-xl">
        Завантаження додатку...
      </div>
    )
  }

  if (!token) {
    return (
      <div className="h-dvh w-screen bg-linear-to-b from-[#2a2a2a] to-black overflow-y-auto">
        <div className="min-h-full flex items-center justify-center py-8">
          <Routes>
            <Route path="/login" element={<AuthPage isLoginMode={true} />} />
            <Route path="/register" element={<AuthPage isLoginMode={false} />} />
            <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
        </div>
      </div>
    )
  }

  return (
    <PlayerContextProvider>
      <NotificationProvider>
        <div className="h-dvh w-screen bg-black text-white flex flex-col p-2 gap-2 overflow-hidden select-none">
          {/* Верхній Navbar */}
          <Navbar onToggleSidebar={() => setIsSidebarOpen((open) => !open)} />

          {/* Головна контентна зона */}
          <div className="flex flex-1 min-h-0 gap-2 relative overflow-hidden w-full">
            
            {/* Бокова панель (Sidebar) — фіксована ширина з приховуванням контенту, що вилазить */}
            <div 
              style={{ width: isSidebarCollapsed ? '72px' : undefined }}
              className={`h-full transition-all duration-300 ease-in-out shrink-0 hidden lg:block overflow-hidden rounded-lg
                ${!isSidebarCollapsed ? 'w-[24%] max-w-[380px] min-w-[260px]' : ''}`}
            >
              <Sidebar 
                isOpen={isSidebarOpen} 
                onClose={() => setIsSidebarOpen(false)} 
                collapsed={isSidebarCollapsed}
                onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
              />
            </div>

            {/* Мобільна версія сайдбара */}
            <div className="lg:hidden">
              <Sidebar 
                isOpen={isSidebarOpen} 
                onClose={() => setIsSidebarOpen(false)} 
                collapsed={false}
                onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
              />
            </div>

            {/* Сторінки додатку — заповнюють увесь простір поруч із сайдбаром */}
            <div ref={contentRef} className="flex-1 min-w-0 bg-[#121212] rounded-lg text-white p-3 sm:p-5 overflow-y-auto custom-scrollbar">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/album/:id" element={<AlbumPage />} />
                <Route path="/playlist/:id" element={<PlaylistPage />} />
                <Route path="/artist/:name" element={<ArtistPage />} />
                <Route path="/admin" element={<AdminPanel />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/musician" element={<MusicianPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </div>

            {panel && <RightPanel view={panel} onViewChange={setPanel} onClose={() => setPanel(null)} />}
          </div>

          {/* Нижній плеєр */}
          <Player panel={panel} onTogglePanel={(view) => setPanel((p) => (p === view ? null : view))} />
        </div>

        {/* Повноекранний програвач */}
        <FullScreenPlayer />
      </NotificationProvider>
    </PlayerContextProvider>
  )
}

export default App