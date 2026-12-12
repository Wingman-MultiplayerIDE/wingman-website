// StringTune is driven by plain HTML attributes (string="split", string-strength="0.2", …).
import 'react';

declare module 'react' {
  interface HTMLAttributes<T> {
    string?: string;
    'string-split'?: string;
    'string-strength'?: string;
    'string-radius'?: string;
    'string-position-strength'?: string;
    'string-position-tension'?: string;
    'string-position-friction'?: string;
    'string-rotation-strength'?: string;
    'string-rotation-tension'?: string;
    'string-rotation-friction'?: string;
    'string-continuous-push'?: string;
  }
}
