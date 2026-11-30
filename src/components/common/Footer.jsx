import React from 'react';
import CubeTechCube from './CubeTechCube.jsx';

export default function Footer() {
  return (
    <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="border-t border-slate-200/70 pt-5 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          <CubeTechCube className="w-4 h-4" />
          <span className="font-semibold text-slate-600">CubeTech Innovations</span>
          <span>· Cebu, Philippines</span>
        </div>
        <div>Community, connected.</div>
        <div>Reenah Mae R. Campilanan.2005</div>
      </div>
    </footer>
  );
}