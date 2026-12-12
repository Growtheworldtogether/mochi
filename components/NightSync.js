'use client';
import { useEffect } from 'react';

/** Keeps the page background in step when night starts or ends while the app is open. */
export default function NightSync({ night }) {
  useEffect(() => {
    document.documentElement.classList.toggle('night', night);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#121A33' : '#f4f2ee');
  }, [night]);
  return null;
}
