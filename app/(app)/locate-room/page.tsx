'use client';

import { useEffect, useState, useRef, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { House, ArrowLeft } from 'phosphor-react';

type ClassroomStatus = 'selected' | 'available' | 'in-progress';

const WINGS = ['A-Wing', 'B-Wing', 'C-Wing', 'D-Wing'] as const;
const FLOORS = ['Level 1', 'Level 2', 'Level 3'] as const;

function RoomDetailsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomId = searchParams.get('room') || '';
  
  const [svgContent, setSvgContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Pan and zoom state
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const svgContainerRef = useRef<HTMLDivElement>(null);

  // Parse room ID to get wing and floor
  const getRoomDetails = (room: string) => {
    if (!room) return { wing: '', floor: '', floorNum: null };
    
    const wingLetter = room.charAt(0);
    const floorDigit = parseInt(room.charAt(1));
    
    const wing = `${wingLetter}-Wing`;
    const floor = `Level ${floorDigit}`;
    
    return { wing, floor, floorNum: floorDigit };
  };

  const { wing, floor, floorNum } = getRoomDetails(roomId);

  // Fetch SVG when component mounts
  useEffect(() => {
    if (!floorNum) {
      setError('Invalid room ID');
      return;
    }

    setLoading(true);
    setError(null);
    
    const svgPath = `/d-wing-${floorNum}.svg`;
    console.log('🔍 Fetching SVG:', svgPath);
    
    fetch(svgPath)
      .then(response => {
        console.log('📡 SVG fetch response:', response.ok);
        if (!response.ok) throw new Error(`Failed to load SVG: ${svgPath}`);
        return response.text();
      })
      .then(svgText => {
        console.log('✅ SVG loaded, length:', svgText.length);
        setSvgContent(svgText);
        setLoading(false);
      })
      .catch(err => {
        console.error('❌ SVG fetch error:', err);
        setError(err.message);
        setLoading(false);
      });
  }, [floorNum]);

  // Add wheel event listener for zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setScale(prev => Math.max(0.5, Math.min(4, prev + delta)));
    };

    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, []);

    // Memoize the SVG HTML object
  const svgHtml = useMemo(() => {
    return svgContent ? { __html: svgContent } : { __html: '' };
  }, [svgContent]);

  // Apply styles to highlight the selected room
  useEffect(() => {
    if (!svgContent || !roomId) return;

    const applyStylesToRoom = (id: string) => {
      const classroom = document.getElementById(id.toLowerCase());
      if (!classroom) {
        console.log(`✗ Could not find element with id: ${id.toLowerCase()}`);
        return false;
      }

      const color =  {
          fill: 'rgba(59, 130, 246, 0.25)',
          stroke: 'rgba(59, 130, 246, 1)',
          hover: 'rgba(59, 130, 246, 0.7)'
        };
      
      // Apply highlighted styles
      classroom.style.fill = color.fill;
      classroom.style.stroke = color.stroke;
      classroom.style.strokeWidth = '1';
      classroom.style.transition = 'fill 0.2s ease';
      classroom.style.filter = 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.6))';
      
      console.log(`✓ Applied highlight to ${id}`);
      return true;
    };

    let retries = 0;
    const maxRetries = 10;

    const applyStyles = () => {
      const applied = applyStylesToRoom(roomId);

      if (!applied && retries < maxRetries) {
        retries++;
        console.log(`Retrying... (${retries}/${maxRetries})`);
        setTimeout(applyStyles, 100);
      }
    };

    // Initial application with multiple attempts
    setTimeout(applyStyles, 0);
    setTimeout(applyStyles, 100);
    setTimeout(applyStyles, 300);
    setTimeout(applyStyles, 500);

    // Use MutationObserver to watch for SVG changes
    const svgWrapper = document.getElementById('svg-wrapper');
    if (svgWrapper) {
      const observer = new MutationObserver(() => {
        setTimeout(applyStyles, 50);
        setTimeout(applyStyles, 200);
      });

      observer.observe(svgWrapper, {
        childList: true,
        subtree: true,
        attributes: false,
      });

      return () => {
        observer.disconnect();
      };
    }
  }, [svgContent, roomId]);

  // Zoom controls
  const handleZoomIn = () => {
    setScale(prev => Math.min(prev + 0.25, 4));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev - 0.25, 0.5));
  };

  const handleResetView = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  // Pan controls with mouse
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === containerRef.current || 
        (e.target as HTMLElement).closest('svg') ||
        (e.target as HTMLElement).closest('#svg-wrapper')) {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch controls for mobile
  const touchStartRef = useRef({ x: 0, y: 0, distance: 0 });
  
  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - position.x,
        y: e.touches[0].clientY - position.y
      });
    } else if (e.touches.length === 2) {
      const distance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      touchStartRef.current = { 
        x: position.x, 
        y: position.y, 
        distance 
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 1 && isDragging) {
      setPosition({
        x: e.touches[0].clientX - dragStart.x,
        y: e.touches[0].clientY - dragStart.y
      });
    } else if (e.touches.length === 2) {
      const distance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const scaleChange = distance / touchStartRef.current.distance;
      setScale(prev => Math.max(0.5, Math.min(4, prev * scaleChange)));
      touchStartRef.current.distance = distance;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .svg-container svg {
          width: 150%;
          height: auto;
          min-width: 800px;
          display: block;
        }
        @media (min-width: 768px) {
          .svg-container svg {
            width: 200%;
            min-width: 1200px;
          }
        }
        .room-details-container {
          position: absolute;
          top: 85px;
          left: 0;
          right: 0;
          bottom: 80px;
          touch-action: none;
        }
        @media (min-width: 768px) {
          .room-details-container {
            top: 90px;
            bottom: 36px;
          }
        }
      `}} />
      <div className="room-details-container flex flex-col w-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 shadow-sm flex-shrink-0">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-4 mb-3">
              <button
                onClick={() => router.back()}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors"
                style={{ color: 'var(--color-primary)' }}
              >
                <ArrowLeft size={20} weight="bold" />
                <span className="text-sm font-medium">Back</span>
              </button>
            </div>
            
            <div className="flex items-center gap-3">
              <House size={24} weight="fill" style={{ color: 'var(--color-primary)' }} />
              <div>
                <h1 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--color-primary)' }}>
                  Room {roomId}
                </h1>
                <p className="text-sm text-slate-600">
                  {wing} • {floor}
                </p>
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 text-sm mt-4 pt-4 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded border-2" style={{ 
                  backgroundColor: 'rgba(59, 130, 246, 0.5)', 
                  borderColor: 'rgba(59, 130, 246, 1)',
                  filter: 'drop-shadow(0 0 4px rgba(59, 130, 246, 0.4))'
                }}></div>
                <span className="font-medium" style={{ color: 'var(--color-text)' }}>Selected Room</span>
              </div>
            </div>
          </div>
        </div>

        {/* Map Container */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 mx-auto mb-4" style={{ borderColor: 'var(--color-primary)' }}></div>
              <p className="font-medium" style={{ color: 'var(--color-text)' }}>Loading floor plan...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center p-4" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
            <div className="bg-red-50 border-2 border-red-200 rounded-xl p-8 max-w-md">
              <div className="text-red-600 text-4xl mb-4">⚠️</div>
              <h2 className="text-red-900 font-bold text-xl mb-2">Error Loading Map</h2>
              <p className="text-red-800 mb-4">{error}</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 relative overflow-hidden bg-slate-50">
            {svgContent && (
              <div
                ref={containerRef}
                className="w-full h-full"
                style={{ 
                  cursor: isDragging ? 'grabbing' : 'grab',
                  touchAction: 'none'
                }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                {/* SVG Container with transform */}
                <div
                  ref={svgContainerRef}
                  className="w-full h-full flex items-center justify-center"
                  style={{
                    transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                    transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                  }}
                >
                  <div 
                    id="svg-wrapper"
                    dangerouslySetInnerHTML={svgHtml}
                    className="svg-container"
                    style={{
                      maxWidth: '100%',
                      maxHeight: '100%',
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  />
                </div>
              </div>
            )}

            {/* Zoom Controls */}
            {svgContent && (
              <>
                <div className="absolute bottom-4 sm:bottom-6 right-4 sm:right-6 flex flex-col gap-1 bg-white rounded-lg shadow-lg border border-slate-200 overflow-hidden z-20 pointer-events-auto">
                  <button
                    onClick={handleZoomIn}
                    className="px-3 sm:px-4 py-2 sm:py-3 hover:bg-slate-100 active:bg-slate-200 transition-colors border-b border-slate-200"
                    title="Zoom in"
                  >
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                  
                  <button
                    onClick={handleZoomOut}
                    className="px-3 sm:px-4 py-2 sm:py-3 hover:bg-slate-100 active:bg-slate-200 transition-colors"
                    title="Zoom out"
                  >
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
                    </svg>
                  </button>
                </div>

                {/* Zoom Level Indicator */}
                <div className="absolute top-4 right-4 sm:right-6 bg-white px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg shadow-md border border-slate-200 z-20 pointer-events-auto">
                  <span className="text-xs sm:text-sm font-semibold text-slate-700">{Math.round(scale * 100)}%</span>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default function RoomDetailsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-full w-full bg-slate-50 overflow-hidden">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading room details...</p>
        </div>
      </div>
    }>
      <RoomDetailsPageContent />
    </Suspense>
  );
}