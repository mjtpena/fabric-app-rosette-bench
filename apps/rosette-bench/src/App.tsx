import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { HomePage } from './pages/HomePage';
import { PanelPage } from './pages/PanelPage';
import { RibbonsPage } from './pages/RibbonsPage';
import { RubricPage } from './pages/RubricPage';
import { ScoreSheetPage } from './pages/ScoreSheetPage';
import { TiebreakPage } from './pages/TiebreakPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/score" element={<ScoreSheetPage />} />
      <Route path="/rubric" element={<RubricPage />} />
      <Route path="/panel" element={<PanelPage />} />
      <Route path="/tiebreak" element={<TiebreakPage />} />
      <Route path="/ribbons" element={<RibbonsPage />} />
      <Route path="/about" element={<AboutPage />} />
    </Routes>
  );
}
