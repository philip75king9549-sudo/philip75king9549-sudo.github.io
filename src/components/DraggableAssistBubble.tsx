import { useEffect, useRef, useState } from 'react';

interface DraggableAssistBubbleProps {
  onEndAssistance: () => void | Promise<void>;
}

interface Position {
  x: number;
  y: number;
}

export default function DraggableAssistBubble({
  onEndAssistance,
}: DraggableAssistBubbleProps) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const [position, setPosition] = useState<Position>({ x: -1, y: 96 });
  const [dragging, setDragging] = useState(false);

  const getBounds = () => {
    const bubble = bubbleRef.current;
    const parent = bubble?.parentElement;
    if (!bubble || !parent) return null;

    return {
      parent: parent.getBoundingClientRect(),
      bubble: bubble.getBoundingClientRect(),
    };
  };

  const clampPosition = (next: Position): Position => {
    const bounds = getBounds();
    if (!bounds) return next;

    return {
      x: Math.min(
        Math.max(4, next.x),
        Math.max(4, bounds.parent.width - bounds.bubble.width - 4),
      ),
      y: Math.min(
        Math.max(8, next.y),
        Math.max(8, bounds.parent.height - bounds.bubble.height - 8),
      ),
    };
  };

  useEffect(() => {
    const placeAtRightEdge = () => {
      const bounds = getBounds();
      if (!bounds) return;

      setPosition((current) => clampPosition({
        x: current.x < 0
          ? bounds.parent.width - bounds.bubble.width - 4
          : current.x,
        y: current.y,
      }));
    };

    placeAtRightEdge();
    const observer = new ResizeObserver(placeAtRightEdge);
    if (bubbleRef.current?.parentElement) {
      observer.observe(bubbleRef.current.parentElement);
    }
    return () => observer.disconnect();
  }, []);

  const snapToEdge = () => {
    const bounds = getBounds();
    if (!bounds) return;

    setPosition((current) => {
      const center = current.x + bounds.bubble.width / 2;
      const snapX = center < bounds.parent.width / 2
        ? 4
        : bounds.parent.width - bounds.bubble.width - 4;
      return clampPosition({ x: snapX, y: current.y });
    });
  };

  return (
    <div
      ref={bubbleRef}
      className={`absolute z-45 w-14 bg-white/95 backdrop-blur-xs border border-emerald-200 py-2 px-1 rounded-2xl shadow-lg flex flex-col items-center gap-2 pointer-events-auto select-none touch-none ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        left: `${Math.max(0, position.x)}px`,
        top: `${position.y}px`,
      }}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest('button')) return;
        const bounds = getBounds();
        if (!bounds) return;

        dragOffsetRef.current = {
          x: event.clientX - bounds.bubble.left,
          y: event.clientY - bounds.bubble.top,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }}
      onPointerMove={(event) => {
        if (!dragging) return;
        const bounds = getBounds();
        if (!bounds) return;

        setPosition(clampPosition({
          x: event.clientX - bounds.parent.left - dragOffsetRef.current.x,
          y: event.clientY - bounds.parent.top - dragOffsetRef.current.y,
        }));
      }}
      onPointerUp={(event) => {
        if (!dragging) return;
        event.currentTarget.releasePointerCapture(event.pointerId);
        setDragging(false);
        snapToEdge();
      }}
      onPointerCancel={() => {
        setDragging(false);
        snapToEdge();
      }}
      aria-label="同屏协助悬浮窗，可拖动到屏幕两侧"
    >
      <span className="relative flex h-2.5 w-2.5 shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
      </span>
      <div className="text-center">
        <span className="text-[10px] font-black text-emerald-950 leading-tight block">
          🎙️ 同屏
          <br />
          连线中
        </span>
        <span className="text-[8px] font-bold text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded mt-1 inline-block">
          已免提
        </span>
      </div>
      <button
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => void onEndAssistance()}
        className="w-10 min-h-10 px-1 py-1 text-white rounded-xl text-[9px] font-black leading-tight transition shadow-sm flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95"
        style={{ backgroundColor: '#dc2626' }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shrink-0" />
        <span>结束协助</span>
      </button>
    </div>
  );
}
