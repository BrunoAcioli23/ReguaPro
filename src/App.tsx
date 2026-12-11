import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from 'react-router'
import { Toaster } from 'sonner'
import { AuthProvider, ehAdmin, useAuth } from '@/hooks/auth'
import { FullPageSpinner } from '@/components/ui'
import Landing from '@/pages/public/Landing'

// Só carregado em `npm run demo`; em produção o Vite remove esse código.
const DemoBanner = import.meta.env.MODE === 'demo' ? lazy(() => import('@/demo/Banner')) : null

const Entrar = lazy(() => import('@/pages/public/Entrar'))
const CriarConta = lazy(() => import('@/pages/public/CriarConta'))
const Agendar = lazy(() => import('@/pages/public/Agendar'))
const Barbearia = lazy(() => import('@/pages/public/Barbearia'))
const MeusAgendamentos = lazy(() => import('@/pages/public/MeusAgendamentos'))
const FilaCliente = lazy(() => import('@/pages/public/FilaCliente'))
const NaoEncontrada = lazy(() => import('@/pages/public/NaoEncontrada'))
const AppLayout = lazy(() => import('@/layouts/AppLayout'))
const Hoje = lazy(() => import('@/pages/app/Hoje'))
const Agenda = lazy(() => import('@/pages/app/Agenda'))
const Fila = lazy(() => import('@/pages/app/Fila'))
const FilaCartaz = lazy(() => import('@/pages/app/FilaCartaz'))
const Atendimentos = lazy(() => import('@/pages/app/Atendimentos'))
const Clientes = lazy(() => import('@/pages/app/Clientes'))
const Catalogo = lazy(() => import('@/pages/app/Catalogo'))
const Configuracoes = lazy(() => import('@/pages/app/Configuracoes'))
const Assinar = lazy(() => import('@/pages/app/Assinar'))
const Admin = lazy(() => import('@/pages/admin/Admin'))
const Termos = lazy(() => import('@/pages/public/Termos'))
const Privacidade = lazy(() => import('@/pages/public/Privacidade'))
const AcaoConta = lazy(() => import('@/pages/public/AcaoConta'))

function Protegido({ children }: { children: ReactNode }) {
  const { user, shop, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <FullPageSpinner />
  if (!user) return <Navigate to="/entrar" replace state={{ from: loc.pathname }} />
  if (!shop) return <Navigate to={ehAdmin(user) ? '/admin' : '/criar-conta'} replace />
  return <>{children}</>
}

const s = (el: ReactNode) => <Suspense fallback={<FullPageSpinner />}>{el}</Suspense>

const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  { path: '/entrar', element: s(<Entrar />) },
  { path: '/criar-conta', element: s(<CriarConta />) },
  { path: '/agendar', element: s(<Agendar />) },
  { path: '/b/:id', element: s(<Barbearia />) },
  { path: '/meus-agendamentos', element: s(<MeusAgendamentos />) },
  { path: '/f/:id', element: s(<FilaCliente />) },
  { path: '/admin', element: s(<Admin />) },
  { path: '/termos', element: s(<Termos />) },
  { path: '/privacidade', element: s(<Privacidade />) },
  { path: '/acao', element: s(<AcaoConta />) },
  {
    path: '/painel/fila/cartaz',
    element: s(
      <Protegido>
        <FilaCartaz />
      </Protegido>,
    ),
  },
  {
    path: '/painel',
    element: s(
      <Protegido>
        <AppLayout />
      </Protegido>,
    ),
    children: [
      { index: true, element: s(<Hoje />) },
      { path: 'agenda', element: s(<Agenda />) },
      { path: 'fila', element: s(<Fila />) },
      { path: 'atendimentos', element: s(<Atendimentos />) },
      { path: 'clientes', element: s(<Clientes />) },
      { path: 'catalogo', element: s(<Catalogo />) },
      { path: 'configuracoes', element: s(<Configuracoes />) },
      { path: 'assinar', element: s(<Assinar />) },
    ],
  },
  { path: '*', element: s(<NaoEncontrada />) },
])

export function App() {
  return (
    <AuthProvider>
      {DemoBanner && (
        <Suspense>
          <DemoBanner />
        </Suspense>
      )}
      <RouterProvider router={router} />
      <Toaster
        position="bottom-center"
        theme="dark"
        toastOptions={{
          style: { background: '#1c1c1f', border: '1px solid #3a3a40', color: '#f5f5f5', fontFamily: '"Inter Tight", sans-serif' },
        }}
      />
    </AuthProvider>
  )
}
