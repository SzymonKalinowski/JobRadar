import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { ToastProvider } from './components/Toast'
import { DemoProvider } from './demo/DemoContext'
import Inbox from './pages/Inbox'
import OfferDetail from './pages/OfferDetail'
import Sources from './pages/Sources'
import Stats from './pages/Stats'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DemoProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Inbox />} />
                <Route path="offers/:id" element={<OfferDetail />} />
                <Route path="sources" element={<Sources />} />
                <Route path="stats" element={<Stats />} />
                <Route path="*" element={<Inbox />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </DemoProvider>
    </QueryClientProvider>
  )
}
