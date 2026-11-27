import { mountApp } from '@x10/shared/runtime';
import {
  Award,
  ClipboardCheck,
  Info,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const ICONS: Record<string, ReactNode> = {
  '/': <Sparkles className="size-4" />,
  '/score': <ClipboardCheck className="size-4" />,
  '/rubric': <SlidersHorizontal className="size-4" />,
  '/panel': <Users className="size-4" />,
  '/tiebreak': <Scale className="size-4" />,
  '/ribbons': <Award className="size-4" />,
  '/about': <Info className="size-4" />,
};

const nav = config.nav.map((item) => ({
  ...item,
  icon: ICONS[item.to],
}));

mountApp({ ...config, nav }, <App />);
