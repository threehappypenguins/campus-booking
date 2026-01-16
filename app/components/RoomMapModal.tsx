'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { X, MapPin, ArrowsCounterClockwise } from 'phosphor-react';

const WINGS = ['A-Wing', 'B-Wing', 'C-Wing', 'D-Wing'] as const;
const FLOORS = ['Level 1', 'Level 2', 'Level 3'] as const;

interface RoomMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
}

const getRoomDetails = (room: string) => {
  if (!room || room.length < 2) return { wing: '', floor: '', floorNum: null };

  const wingLetter = room.charAt(0);
  const floorDigit = parseInt(room.charAt(1));
  const wing = `${wingLetter}-Wing`;
  const floor = Number.isNaN(floorDigit) ? '' : `Level ${floorDigit}`;

  return { wing, floor, floorNum: Number.isNaN(floorDigit) ? null : floorDigit };
};

const getFloorNumber = (floorStr: string): number | null => {
  if (floorStr === 'Level 1') return 1;
  if (floorStr === 'Level 2') return 2;
  if (floorStr === 'Level 3') return 3;
  return null;
};

export default function RoomMapModal({ isOpen, onClose, roomId }: RoomMapModalProps) {
  const roomDetails = useMemo(() => getRoomDetails(roomId), [roomId]);
  const [currentWing, setCurrentWing] = useState<string>(roomDetails.wing);
  const [currentFloor, setCurrentFloor] = useState<string>(roomDetails.floor);
  const [showSelector, setShowSelector] = useState<boolean>(false);

  const [svgContent, setSvgContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isMapReady, setIsMapReady] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const hasCenteredRef = useRef(false);

  const isRoomMap = currentWing === roomDetails.wing && currentFloor === roomDetails.floor;

  useEffect(() => {
    if (!isOpen) return;
    setCurrentWing(roomDetails.wing);
    setCurrentFloor(roomDetails.floor);
    setShowSelector(false);
    setScale(1);
    setPosition({ x: 0, y: 0 });
    setIsMapReady(false);
  }, [isOpen, roomDetails.wing, roomDetails.floor]);

  useEffect(() => {
    if (!currentFloor) {
      setSvgContent('');
      setError(null);
      setLoading(false);
      return;
    }

    if (currentWing !== 'D-Wing') {
      setSvgContent('');
      setLoading(false);
      setError('This wing does not have a map yet.');
      return;
    }

    const floorNum = getFloorNumber(currentFloor);
    if (!floorNum) {
      setSvgContent('');
      setLoading(false);
      setError('Invalid floor selection.');
      return;
    }

    setLoading(true);
    setError(null);

    const svgPath = `/d-wing-${floorNum}.svg`;
    fetch(svgPath)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Floor plan not available for ${currentWing} ${currentFloor}.`);
        }
        return response.text();
      })
      .then(svgText => {
        setSvgContent(svgText);
        setLoading(false);
        hasCenteredRef.current = false;
        setIsMapReady(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
        setSvgContent('');
      });
  }, [currentFloor, currentWing]);

  const svgHtml = useMemo(() => {
    return svgContent ? { __html: svgContent } : { __html: '' };
  }, [svgContent]);

  useEffect(() => {
    if (!svgContent || !roomId || !isRoomMap) return;

    const applyStylesToRoom = (id: string) => {
      const classroom = document.getElementById(id.toLowerCase());
      if (!classroom) {
        return false;
      }

      const color = {
        fill: 'rgba(59, 130, 246, 0.25)',
        stroke: 'rgba(59, 130, 246, 1)',
        hover: 'rgba(59, 130, 246, 0.7)'
      };

      classroom.style.fill = color.fill;
      classroom.style.stroke = color.stroke;
      classroom.style.strokeWidth = '1';
      classroom.style.transition = 'fill 0.2s ease';
      classroom.style.filter = 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.6))';

      return true;
    };

    let retries = 0;
    const maxRetries = 10;

    const applyStyles = () => {
      const applied = applyStylesToRoom(roomId);

      if (!applied && retries < maxRetries) {
        retries++;
        setTimeout(applyStyles, 100);
      }
    };

    setTimeout(applyStyles, 0);
    setTimeout(applyStyles, 100);
    setTimeout(applyStyles, 300);
    setTimeout(applyStyles, 500);

    const svgWrapper = document.getElementById('room-map-svg-wrapper');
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
  }, [svgContent, roomId, isRoomMap]);

  useEffect(() => {
    if (!svgContent || !roomId || !isRoomMap) {
      hasCenteredRef.current = false;
      setIsMapReady(false);
      return;
    }

    if (hasCenteredRef.current) return;

    const classroom = document.getElementById(roomId.toLowerCase());
    const container = containerRef.current;
    const svgElement = svgContainerRef.current?.querySelector('svg');

    if (!classroom || !container || !svgElement) {
      const timer = setTimeout(() => {
        hasCenteredRef.current = false;
      }, 100);
      return () => clearTimeout(timer);
    }

    hasCenteredRef.current = true;

    const calculateZoomAndCenter = () => {
      setPosition({ x: 0, y: 0 });
      setScale(1);

      setTimeout(() => {
        const containerRect = container.getBoundingClientRect();
        const containerWidth = containerRect.width;
        const containerHeight = containerRect.height;

        const roomRect = classroom.getBoundingClientRect();
        const roomWidth = roomRect.width;
        const roomHeight = roomRect.height;

        const paddingFactor = 0.6;
        const scaleX = (containerWidth * paddingFactor) / roomWidth;
        const scaleY = (containerHeight * paddingFactor) / roomHeight;
        const calculatedZoom = Math.min(scaleX, scaleY, 4);
        const finalZoom = Math.max(calculatedZoom, 0.5);

        setScale(finalZoom);

        setTimeout(() => {
          const roomRectAfterZoom = classroom.getBoundingClientRect();
          const containerRectAfterZoom = container.getBoundingClientRect();

          const roomCenterX = roomRectAfterZoom.left + roomRectAfterZoom.width / 2;
          const roomCenterY = roomRectAfterZoom.top + roomRectAfterZoom.height / 2;
          const containerCenterX = containerRectAfterZoom.left + containerRectAfterZoom.width / 2;
          const containerCenterY = containerRectAfterZoom.top + containerRectAfterZoom.height / 2;

          setPosition({
            x: containerCenterX - roomCenterX,
            y: containerCenterY - roomCenterY
          });

          setTimeout(() => setIsMapReady(true), 150);
        }, 100);
      }, 50);
    };

    setTimeout(calculateZoomAndCenter, 150);
  }, [svgContent, roomId, isRoomMap]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // Calculate zoom delta
      const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
      setScale(prev => {
        const newScale = Math.max(0.5, Math.min(4, prev * zoomFactor));
        
        // Calculate the point in the SVG coordinate space before zoom
        const svgX = (x - rect.width / 2 - position.x) / prev;
        const svgY = (y - rect.height / 2 - position.y) / prev;
        
        // Calculate new position to keep the point under cursor fixed
        const newPosition = {
          x: x - rect.width / 2 - svgX * newScale,
          y: y - rect.height / 2 - svgY * newScale
        };
        
        setPosition(newPosition);
        return newScale;
      });
    };

    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [scale, position]);

  const handleZoomIn = () => {
    setScale(prev => Math.min(prev + 0.25, 4));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev - 0.25, 0.5));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === containerRef.current ||
      (e.target as HTMLElement).closest('svg') ||
      (e.target as HTMLElement).closest('#room-map-svg-wrapper')) {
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

  const lastClickRef = useRef({ time: 0, x: 0, y: 0 });
  const lastTapRef = useRef({ time: 0, x: 0, y: 0 });

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Zoom in by 1.5x at the clicked point
    const zoomFactor = 1.5;
    const newScale = Math.min(4, scale * zoomFactor);

    // Calculate the point in the SVG coordinate space before zoom
    const svgX = (x - rect.width / 2 - position.x) / scale;
    const svgY = (y - rect.height / 2 - position.y) / scale;

    // Calculate new position to keep the point under cursor fixed
    const newPosition = {
      x: x - rect.width / 2 - svgX * newScale,
      y: y - rect.height / 2 - svgY * newScale
    };

    setScale(newScale);
    setPosition(newPosition);
  };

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

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 0 && e.changedTouches.length === 1) {
      // Single touch ended - check for double tap
      const touch = e.changedTouches[0];
      const now = Date.now();
      const timeSinceLastTap = now - lastTapRef.current.time;
      const distanceFromLastTap = Math.hypot(
        touch.clientX - lastTapRef.current.x,
        touch.clientY - lastTapRef.current.y
      );

      // If tap was within 300ms and 50px of last tap, treat as double tap
      if (timeSinceLastTap < 300 && distanceFromLastTap < 50) {
        e.preventDefault();
        const container = containerRef.current;
        if (!container) return;

        const rect = container.getBoundingClientRect();
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;

        // Zoom in by 1.5x at the tapped point
        const zoomFactor = 1.5;
        const newScale = Math.min(4, scale * zoomFactor);

        // Calculate the point in the SVG coordinate space before zoom
        const svgX = (x - rect.width / 2 - position.x) / scale;
        const svgY = (y - rect.height / 2 - position.y) / scale;

        // Calculate new position to keep the point under cursor fixed
        const newPosition = {
          x: x - rect.width / 2 - svgX * newScale,
          y: y - rect.height / 2 - svgY * newScale
        };

        setScale(newScale);
        setPosition(newPosition);
        lastTapRef.current = { time: 0, x: 0, y: 0 }; // Reset to prevent triple tap
      } else {
        // Record this tap for potential double tap
        lastTapRef.current = {
          time: now,
          x: touch.clientX,
          y: touch.clientY
        };
      }
    }
    setIsDragging(false);
  };

  if (!isOpen) return null;

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
        .room-map-svg-container svg {
          width: 150%;
          height: auto;
          min-width: 800px;
          display: block;
        }
        @media (min-width: 768px) {
          .room-map-svg-container svg {
            width: 200%;
            min-width: 1200px;
          }
        }
      `}} />
      <div className="fixed inset-0 z-50 bg-black bg-opacity-50" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="w-full max-w-6xl h-[80vh] rounded-2xl shadow-xl flex flex-col overflow-hidden pointer-events-auto"
          style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-4 sm:px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--color-border)' }}>
            <div>
              <h2 className="text-lg sm:text-xl font-bold" style={{ color: 'var(--color-text)' }}>
                Room {roomId} Map
              </h2>
              <div className="flex items-center gap-2 text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
                <MapPin size={14} weight="fill" />
                <span>{roomDetails.wing} • {roomDetails.floor}</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="hover:opacity-70 transition"
              style={{ color: 'var(--color-text-muted)' }}
              aria-label="Close map modal"
            >
              <X size={24} />
            </button>
          </div>

          <div className="px-4 sm:px-6 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowSelector(prev => !prev)}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition"
                style={{
                  backgroundColor: 'var(--color-bg-muted)',
                  color: 'var(--color-text)',
                  border: '1px solid var(--color-border)'
                }}
              >
                {showSelector ? 'Hide wing & floor' : 'Choose another wing & floor'}
              </button>
              {!isRoomMap && (
                <button
                  onClick={() => {
                    setCurrentWing(roomDetails.wing);
                    setCurrentFloor(roomDetails.floor);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'white'
                  }}
                >
                  <ArrowsCounterClockwise size={16} weight="bold" />
                  Back to room map
                </button>
              )}
            </div>

            {showSelector && (
              <div
                className="mt-3 p-3 rounded-lg"
                style={{ backgroundColor: 'var(--color-bg-muted)', border: '1px solid var(--color-border)' }}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="room-map-wing" className="block text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
                      Wing
                    </label>
                    <select
                      id="room-map-wing"
                      value={currentWing}
                      onChange={(e) => {
                        const nextWing = e.target.value;
                        setCurrentWing(nextWing);
                        if (nextWing !== 'D-Wing') {
                          setCurrentFloor('');
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg outline-none"
                      style={{
                        backgroundColor: 'var(--color-bg)',
                        color: 'var(--color-text)',
                        border: '1px solid var(--color-border)'
                      }}
                    >
                      {WINGS.map((wing) => (
                        <option key={wing} value={wing}>{wing}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="room-map-floor" className="block text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
                      Floor
                    </label>
                    <select
                      id="room-map-floor"
                      value={currentFloor}
                      onChange={(e) => setCurrentFloor(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg outline-none"
                      style={{
                        backgroundColor: 'var(--color-bg)',
                        color: 'var(--color-text)',
                        border: '1px solid var(--color-border)'
                      }}
                      disabled={currentWing !== 'D-Wing'}
                    >
                      <option value="">Select a floor</option>
                      {FLOORS.map((floor) => (
                        <option key={floor} value={floor}>{floor}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div 
            className="flex-1 relative overflow-hidden h-full"
            style={{ backgroundColor: 'var(--color-bg-muted)' }}
          >
            {!currentFloor ? (
              <div className="flex-1 flex items-center justify-center h-full p-6" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Select a wing and floor to view the map.
                </p>
              </div>
            ) : loading ? (
              <div className="flex-1 flex items-center justify-center h-full" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-4 mx-auto mb-3" style={{ borderColor: 'var(--color-primary)' }} />
                  <p className="font-medium" style={{ color: 'var(--color-text)' }}>Loading floor plan...</p>
                </div>
              </div>
            ) : error ? (
              <div className="flex-1 flex items-center justify-center h-full p-4" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
                <div 
                  className="border-2 rounded-xl p-6 max-w-md"
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderColor: 'var(--color-error)',
                  }}
                >
                  <div className="text-3xl mb-3" style={{ color: 'var(--color-error)' }}>⚠️</div>
                  <h3 className="font-bold text-lg mb-1" style={{ color: 'var(--color-error)' }}>Error Loading Map</h3>
                  <p className="text-sm" style={{ color: 'var(--color-error)' }}>{error}</p>
                </div>
              </div>
            ) : (
              <div 
                className="flex-1 relative overflow-hidden h-full"
                style={{ backgroundColor: '#ffffff' }}
              >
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
                    onDoubleClick={handleDoubleClick}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                  >
                    <div
                      ref={svgContainerRef}
                      className="w-full h-full flex items-center justify-center"
                      style={{
                        transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                        transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                        opacity: isRoomMap ? (isMapReady ? 1 : 0) : 1,
                        pointerEvents: isRoomMap ? (isMapReady ? 'auto' : 'none') : 'auto'
                      }}
                    >
                      <div
                        id="room-map-svg-wrapper"
                        dangerouslySetInnerHTML={svgHtml}
                        className="room-map-svg-container"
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

                {svgContent && (
                  <>
                    <div 
                      className="absolute bottom-4 right-4 flex flex-col gap-1 rounded-lg shadow-lg border overflow-hidden z-20 pointer-events-auto"
                      style={{
                        backgroundColor: 'var(--color-bg)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      <button
                        onClick={handleZoomIn}
                        className="px-3 py-2 transition-colors border-b"
                        style={{
                          borderColor: 'var(--color-border)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--color-bg-muted)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                        title="Zoom in"
                      >
                        <svg 
                          className="w-4 h-4" 
                          fill="none" 
                          viewBox="0 0 24 24" 
                          stroke="currentColor"
                          style={{ color: 'var(--color-text)' }}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                        </svg>
                      </button>

                      <button
                        onClick={handleZoomOut}
                        className="px-3 py-2 transition-colors"
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--color-bg-muted)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                        title="Zoom out"
                      >
                        <svg 
                          className="w-4 h-4" 
                          fill="none" 
                          viewBox="0 0 24 24" 
                          stroke="currentColor"
                          style={{ color: 'var(--color-text)' }}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
                        </svg>
                      </button>
                    </div>

                    <div 
                      className="absolute top-4 right-4 px-3 py-2 rounded-lg shadow-md border z-20 pointer-events-auto"
                      style={{
                        backgroundColor: 'var(--color-bg)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      <span 
                        className="text-xs font-semibold"
                        style={{ color: 'var(--color-text)' }}
                      >
                        {Math.round(scale * 100)}%
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

