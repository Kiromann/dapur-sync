// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { lazy } from 'react';
import { Navigate, createBrowserRouter } from 'react-router';
import Loadable from '../layouts/full/shared/loadable/Loadable';

/* *** Layouts *** */
const FullLayout = Loadable(lazy(() => import('../layouts/full/FullLayout')));
const BlankLayout = Loadable(lazy(() => import('../layouts/blank/BlankLayout')));

/* *** Modul Utama KDS/POS *** */
const LiveBoard = Loadable(lazy(() => import('../views/kds/live-board')));
const OrdersPage = Loadable(lazy(() => import('../views/kds/orders')));
const MenuInventoryPage = Loadable(lazy(() => import('../views/kds/menu-inventory')));
const EventFeedPage = Loadable(lazy(() => import('../views/kds/event-feed')));

/* *** Auth & Error *** */
const Login = Loadable(lazy(() => import('../views/auth/authforms/auth-login'))); // sesuaikan path file login di repo
const ErrorPage = Loadable(lazy(() => import('../views/auth/error')));

const Router = [
  {
    path: '/',
    element: <FullLayout />,
    children: [
      { path: '/', element: <Navigate to="/live-board" replace /> },
      { path: '/live-board', element: <LiveBoard /> },
      { path: '/orders', element: <OrdersPage /> },
      { path: '/menu-inventory', element: <MenuInventoryPage /> },
      { path: '/event-feed', element: <EventFeedPage /> },
      { path: '*', element: <Navigate to="/auth/404" replace /> },
    ],
  },
  {
    path: '/auth',
    element: <BlankLayout />,
    children: [
      { path: 'login', element: <Login /> },
      { path: '404', element: <ErrorPage /> },
      { path: '*', element: <Navigate to="/auth/404" replace /> },
    ],
  },
];

const router = createBrowserRouter(Router);

export default router;