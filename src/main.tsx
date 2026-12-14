import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Project } from './pages/Project';
import { startSmoothScroll } from './motion/engine';
import './styles.css';

// /about/ and /about serve the same file: use the one form every check expects.
if (location.pathname.length > 1 && location.pathname.endsWith('/')) {
  history.replaceState(history.state, '', (location.pathname.replace(/\/+$/, '') || '/') + location.search + location.hash);
}

startSmoothScroll();

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      // Section deep links open the pavilion at that section.
      { path: '/work', element: <Home /> },
      { path: '/experience', element: <Home /> },
      { path: '/about', element: <Home /> },
      { path: '/work/:slug', element: <Project /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
