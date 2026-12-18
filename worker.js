// Masa hesablaması ayrıca axında aparılır ki, səhifə donmasın.
import { solveSeating } from './solver.js';

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: solveSeating(data) });
  } catch (e) {
    self.postMessage({ error: String(e?.message || e) });
  }
};
