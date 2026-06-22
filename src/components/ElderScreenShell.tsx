import React from 'react';
import { useViewport } from './PhoneViewport';
import BottomNav from './BottomNav';

interface ElderScreenShellProps {
  children: React.ReactNode;
  mode?: 'standalone' | 'embedded';
  showBottomNav?: boolean;
  activeTab?: 'home' | 'contacts' | 'none';
  onNavigate?: (step: string) => void;
  header?: React.ReactNode;
  className?: string;
}

export default function ElderScreenShell({
  children,
  mode,
  showBottomNav = false,
  activeTab = 'none',
  onNavigate,
  header,
  className = ''
}: ElderScreenShellProps) {
  const { embedded: contextEmbedded } = useViewport();
  const isEmbedded = mode === 'embedded' || contextEmbedded;

  return (
    <div 
      className={`w-full bg-[#fff8f3] text-on-surface flex flex-col font-sans max-w-[430px] mx-auto relative overflow-hidden select-none ${
        isEmbedded ? 'h-full' : 'min-h-[100dvh]'
      } ${className}`}
      style={{ 
        height: isEmbedded ? '100%' : undefined,
        minHeight: isEmbedded ? '100%' : undefined,
        maxHeight: isEmbedded ? '100%' : undefined
      }}
    >
      {/* Header */}
      {header && <div className="shrink-0 z-40 relative">{header}</div>}

      {/* Main Content Area (Scrolls inside here only!) */}
      <main className={`flex-1 overflow-y-auto no-scrollbar relative w-full ${showBottomNav ? 'pb-28' : 'pb-12'}`}>
        {children}
      </main>

      {/* Bottom Nav Bar (Positioned absolutely on the shell bottom) */}
      {showBottomNav && (
        <BottomNav activeTab={activeTab} onNavigate={onNavigate || (() => {})} />
      )}
    </div>
  );
}
