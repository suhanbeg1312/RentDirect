import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import 'pannellum/build/pannellum.css';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(<App />);
