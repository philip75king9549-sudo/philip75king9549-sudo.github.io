import React, { createContext, useContext, useEffect, useRef } from 'react';
import { ViewportScrollState } from '../types';

interface ViewportContextType {
  embedded: boolean;
}

const ViewportContext = createContext<ViewportContextType>({
  embedded: false,
});

export const useViewport = () => useContext(ViewportContext);

interface PhoneViewportProps {
  children: React.ReactNode;
  embedded?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onClickCapture?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onMouseDownCapture?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onMouseUpCapture?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onTouchStartCapture?: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchEndCapture?: (e: React.TouchEvent<HTMLDivElement>) => void;
  scrollSyncState?: ViewportScrollState | null;
  scrollSyncStep?: string;
  onScrollSync?: (state: ViewportScrollState) => void;
}

function getScrollableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('*')).filter((element) => {
    const style = window.getComputedStyle(element);
    const scrollsVertically =
      /(auto|scroll)/.test(style.overflowY) &&
      element.scrollHeight > element.clientHeight + 1;
    const scrollsHorizontally =
      /(auto|scroll)/.test(style.overflowX) &&
      element.scrollWidth > element.clientWidth + 1;

    return scrollsVertically || scrollsHorizontally;
  });
}

export default function PhoneViewport({ 
  children, 
  embedded = false, 
  className = '', 
  style,
  onClickCapture,
  onMouseDownCapture,
  onMouseUpCapture,
  onTouchStartCapture,
  onTouchEndCapture,
  scrollSyncState,
  scrollSyncStep,
  onScrollSync
}: PhoneViewportProps) {
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      !scrollSyncState ||
      !viewportRef.current ||
      (scrollSyncStep && scrollSyncState.step !== scrollSyncStep)
    ) {
      return;
    }

    const animationFrame = window.requestAnimationFrame(() => {
      const scrollableElements = getScrollableElements(viewportRef.current!);
      const target = scrollableElements[scrollSyncState.elementIndex];
      if (!target) return;

      const maxTop = Math.max(0, target.scrollHeight - target.clientHeight);
      const maxLeft = Math.max(0, target.scrollWidth - target.clientWidth);
      target.scrollTop = maxTop * scrollSyncState.topRatio;
      target.scrollLeft = maxLeft * scrollSyncState.leftRatio;
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, [scrollSyncState, scrollSyncStep]);

  return (
    <ViewportContext.Provider value={{ embedded }}>
      <div 
        ref={viewportRef}
        onClickCapture={onClickCapture}
        onMouseDownCapture={onMouseDownCapture}
        onMouseUpCapture={onMouseUpCapture}
        onTouchStartCapture={onTouchStartCapture}
        onTouchEndCapture={onTouchEndCapture}
        onScrollCapture={(event) => {
          if (!onScrollSync || !scrollSyncStep || !viewportRef.current) return;

          const target = event.target;
          if (!(target instanceof HTMLElement)) return;

          const scrollableElements = getScrollableElements(viewportRef.current);
          const elementIndex = scrollableElements.indexOf(target);
          if (elementIndex < 0) return;

          const maxTop = Math.max(0, target.scrollHeight - target.clientHeight);
          const maxLeft = Math.max(0, target.scrollWidth - target.clientWidth);

          onScrollSync({
            step: scrollSyncStep,
            elementIndex,
            topRatio: maxTop > 0 ? target.scrollTop / maxTop : 0,
            leftRatio: maxLeft > 0 ? target.scrollLeft / maxLeft : 0,
            updatedAt: Date.now(),
          });
        }}
        className={`relative overflow-hidden flex flex-col select-none bg-[#FFF8EF] ${className}`}
        style={{
          width: '365px',
          height: '745px',
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: '#FFF8EF',
          ...style
        }}
        id="phone-viewport-container"
      >
        {children}
      </div>
    </ViewportContext.Provider>
  );
}
