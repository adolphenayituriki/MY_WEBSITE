import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ContentProvider } from './lib/content.jsx'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import HomePage from './pages/HomePage.jsx'
import FloatingButtons from './components/FloatingButtons.jsx'

// Visitors never download the dashboard code
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin" element={<Suspense fallback={null}><AdminApp /></Suspense>} />
        <Route path="*" element={
          <ContentProvider>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <Navbar />
              <HomePage />
              <Footer />
            </div>
            <FloatingButtons />
          </ContentProvider>
        } />
      </Routes>
    </BrowserRouter>
  )
}
