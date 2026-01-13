'use client';

import { useEffect, useState, useRef, useMemo } from 'react';

type ClassroomStatus = 'available' | 'booked' | 'in-progress';

export default function InteractiveMapPage() {
  const [svgContent, setSvgContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stylesApplied, setStylesApplied] = useState(false);
  
  // Pan and zoom state
  const [scale, setScale] = useState(1); // Start at 100%
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const svgContainerRef = useRef<HTMLDivElement>(null);

  // Classroom statuses (for demo)
  const [classroomStatuses] = useState<Record<string, ClassroomStatus>>({
    'd127': 'available',
  });

  // Add wheel event listener with passive: false to allow preventDefault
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

  const getClassroomColor = (status: ClassroomStatus) => {
    switch (status) {
      case 'available':
        return {
          fill: 'rgba(34, 197, 94, 0.4)',
          stroke: 'rgba(34, 197, 94, 0.8)',
          hover: 'rgba(34, 197, 94, 0.6)'
        };
      case 'booked':
        return {
          fill: 'rgba(239, 68, 68, 0.4)',
          stroke: 'rgba(239, 68, 68, 0.8)',
          hover: 'rgba(239, 68, 68, 0.6)'
        };
      case 'in-progress':
        return {
          fill: 'rgba(234, 179, 8, 0.4)',
          stroke: 'rgba(234, 179, 8, 0.8)',
          hover: 'rgba(234, 179, 8, 0.6)'
        };
    }
  };

  // Memoize the SVG HTML object to prevent re-renders when state changes
  const svgHtml = useMemo(() => {
    return svgContent ? { __html: svgContent } : { __html: '' };
  }, [svgContent]);

  // Fetch SVG
  useEffect(() => {
    console.log('🔍 Fetching SVG...');
    fetch('/d-wing-1.svg')
      .then(response => {
        console.log('📡 SVG fetch response:', response.ok);
        if (!response.ok) throw new Error('Failed to load SVG');
        return response.text();
      })
      .then(svgText => {
        console.log('✅ SVG loaded, length:', svgText.length);
        console.log('First 200 chars:', svgText.substring(0, 200));
        setSvgContent(svgText);
        setLoading(false);
      })
      .catch(err => {
        console.error('❌ SVG fetch error:', err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  // Apply classroom styles with retry logic
  useEffect(() => {
    if (!svgContent) return;

    const applyStylesToClassroom = (id: string, status: ClassroomStatus) => {
      const classroom = document.getElementById(id);
      if (!classroom) return false;

      const color = getClassroomColor(status);
      
      // Check if styles are already correct to avoid unnecessary updates
      if (classroom.style.fill === color.fill) {
        return true;
      }
      
      // Apply styles
      classroom.style.fill = color.fill;
      classroom.style.stroke = color.stroke;
      classroom.style.strokeWidth = '0.5';
      classroom.style.cursor = 'pointer';
      classroom.style.transition = 'fill 0.2s ease';
      classroom.style.pointerEvents = 'auto';
      
      // Only add event listeners once
      if (!classroom.dataset.listenersAdded) {
        classroom.dataset.listenersAdded = 'true';
        
        classroom.addEventListener('mouseenter', function() {
          this.style.fill = color.hover;
        });
        
        classroom.addEventListener('mouseleave', function() {
          this.style.fill = color.fill;
        });
        
        classroom.addEventListener('click', (e) => {
          e.stopPropagation();
          console.log(`Classroom ${id} clicked`);
          alert(`Classroom ${id.toUpperCase()} - Status: ${status}`);
        });
      }
      
      return true;
    };

    let retries = 0;
    const maxRetries = 10;

    const applyStyles = () => {
      let allApplied = true;

      Object.entries(classroomStatuses).forEach(([id, status]) => {
        const applied = applyStylesToClassroom(id, status);
        if (!applied) {
          allApplied = false;
          console.log(`✗ Could not find element with id: ${id}`);
        } else {
          console.log(`✓ Applied styles to ${id}`);
        }
      });

      if (allApplied) {
        setStylesApplied(true);
        console.log('✓ All classroom styles applied successfully');
      } else if (retries < maxRetries) {
        retries++;
        console.log(`Retrying... (${retries}/${maxRetries})`);
        setTimeout(applyStyles, 100);
      }
    };

    // Initial application
    setTimeout(applyStyles, 0);
    setTimeout(applyStyles, 100);
    setTimeout(applyStyles, 300);
    setTimeout(applyStyles, 500);

  }, [svgContent, classroomStatuses]);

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
    e.preventDefault(); // Prevent browser zoom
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
    e.preventDefault(); // Prevent browser zoom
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-slate-50 overflow-hidden">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading floor plan...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-slate-50 overflow-hidden p-4">
        <div className="bg-red-50 border-2 border-red-200 rounded-xl p-8 max-w-md">
          <div className="text-red-600 text-4xl mb-4">⚠️</div>
          <h2 className="text-red-900 font-bold text-xl mb-2">Error Loading Map</h2>
          <p className="text-red-800 mb-4">{error}</p>
          <p className="text-red-600 text-sm">
            Make sure <code className="bg-red-100 px-2 py-1 rounded">d-wing-1.svg</code> is in the public directory.
          </p>
        </div>
      </div>
    );
  }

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
        .map-page-container {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 80px; /* Account for mobile bottom nav */
          touch-action: none; /* Prevent browser zoom */
        }
        @media (min-width: 768px) {
          .map-page-container {
            bottom: 53px; /* Account for desktop footer height + border */
          }
        }
      `}} />
      <div className="map-page-container flex flex-col w-full overflow-hidden">
      {/* Header with Legend */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 shadow-sm flex-shrink-0">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Classroom Map</h1>
            <p className="text-xs sm:text-sm text-slate-600">D Wing Floor Plan</p>
          </div>
          
          {/* Legend */}
          <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 sm:w-5 sm:h-5 rounded border-2" style={{ 
                backgroundColor: 'rgba(34, 197, 94, 0.4)', 
                borderColor: 'rgba(34, 197, 94, 0.8)' 
              }}></div>
              <span className="font-medium text-slate-700">Available</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 sm:w-5 sm:h-5 rounded border-2" style={{ 
                backgroundColor: 'rgba(239, 68, 68, 0.4)', 
                borderColor: 'rgba(239, 68, 68, 0.8)' 
              }}></div>
              <span className="font-medium text-slate-700">Booked</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 sm:w-5 sm:h-5 rounded border-2" style={{ 
                backgroundColor: 'rgba(234, 179, 8, 0.4)', 
                borderColor: 'rgba(234, 179, 8, 0.8)' 
              }}></div>
              <span className="font-medium text-slate-700">In Progress</span>
            </div>
          </div>
        </div>

        {/* Debug Status */}
        {stylesApplied && (
          <div className="mt-2 text-xs text-green-600 font-medium">
            ✓ Classroom D127 highlighted
          </div>
        )}
        {svgContent && !stylesApplied && (
          <div className="mt-2 text-xs text-blue-600 font-medium">
            ⏳ Loading classroom styles...
          </div>
        )}
        {!svgContent && !loading && (
          <div className="mt-2 text-xs text-orange-600 font-medium">
            ⚠ SVG not loaded yet
          </div>
        )}
      </div>

      {/* Map Container - Takes remaining space */}
      <div className="flex-1 relative overflow-hidden bg-slate-50">
        {!svgContent && !loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-slate-600">No map content available</p>
          </div>
        )}
        
        {svgContent && (
          <div
            ref={containerRef}
            className="w-full h-full"
            style={{ 
              cursor: isDragging ? 'grabbing' : 'grab',
              touchAction: 'none' // Prevent browser zoom/scroll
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

        {/* Zoom Controls - Fixed position, outside transform */}
        {svgContent && (
          <>
            <div className="absolute bottom-4 sm:bottom-6 right-4 sm:right-6 flex flex-col gap-1 bg-white rounded-lg shadow-lg border border-slate-200 overflow-hidden z-10 pointer-events-auto">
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

            {/* Zoom Level Indicator - Fixed position */}
            <div className="absolute top-4 right-4 sm:right-6 bg-white px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg shadow-md border border-slate-200 z-10 pointer-events-auto">
              <span className="text-xs sm:text-sm font-semibold text-slate-700">{Math.round(scale * 100)}%</span>
            </div>
          </>
        )}
      </div>
    </div>
    </>
  );
}