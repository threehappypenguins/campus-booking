'use client';

import { useEffect, useState, useRef, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { House, Clock, Calendar, CaretDown, CaretUp, X } from 'phosphor-react';
import { CLASSROOMS } from '@/lib/types';
import { isTimeSlotAvailable, getScheduledClassesForDate, timeOverlaps } from '@/lib/availability';

type ClassroomStatus = 'available' | 'in-progress';

const WINGS = ['A-Wing', 'B-Wing', 'C-Wing', 'D-Wing'] as const;
const AVAILABLE_WINGS = ['D-Wing'] as const;
const FLOORS = ['Level 1', 'Level 2', 'Level 3'] as const;

// Generate time options from 8:00 AM to 4:00 PM in 30-minute increments
const generateTimeOptions = (): string[] => {
  const options: string[] = [];
  for (let hour = 8; hour <= 16; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      if (hour === 16 && minute > 0) break;
      
      const hour12 = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      const amPm = hour >= 12 ? 'PM' : 'AM';
      const timeStr = `${hour12}:${String(minute).padStart(2, '0')} ${amPm}`;
      options.push(timeStr);
    }
  }
  return options;
};

const TIME_OPTIONS = generateTimeOptions();

// Convert 12-hour format string (e.g., "8:00 AM") to 24-hour format (HH:mm)
const convertTo24Hour = (time12: string): string => {
  if (!time12) return '';
  
  const [timePart, amPm] = time12.split(' ');
  const [hour12, minute] = timePart.split(':').map(Number);
  
  let hour24 = hour12;
  if (amPm === 'PM' && hour12 !== 12) {
    hour24 = hour12 + 12;
  } else if (amPm === 'AM' && hour12 === 12) {
    hour24 = 0;
  }
  
  return `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

// Get classrooms for a specific floor
// The first digit after 'D' indicates the floor (D1xx = Floor 1, D2xx = Floor 2, D3xx = Floor 3)
const getClassroomsForFloor = (floor: number): string[] => {
  return CLASSROOMS
    .filter(classroom => {
      const roomId = classroom.id;
      if (!roomId.startsWith('D')) return false;
      const floorDigit = parseInt(roomId.charAt(1));
      return floorDigit === floor;
    })
    .map(classroom => classroom.id);
};

function InteractiveMapPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  
  // Convert 24-hour format (HH:mm) to 12-hour format for display
  const convertTo12Hour = (time24: string): string => {
    if (!time24) return '';
    const [hours, mins] = time24.split(':').map(Number);
    const hour12 = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
    const amPm = hours >= 12 ? 'PM' : 'AM';
    return `${hour12}:${String(mins).padStart(2, '0')} ${amPm}`;
  };

  // Initialize state from URL parameters
  const [wing, setWing] = useState<string>(searchParams.get('wing') || '');
  const [floor, setFloor] = useState<string>(searchParams.get('floor') || '');
  const [date, setDate] = useState<string>(searchParams.get('date') || '');
  const [startTime, setStartTime] = useState<string>(() => {
    const urlStartTime = searchParams.get('startTime');
    return urlStartTime ? convertTo12Hour(urlStartTime) : '';
  });
  const [endTime, setEndTime] = useState<string>(() => {
    const urlEndTime = searchParams.get('endTime');
    return urlEndTime ? convertTo12Hour(urlEndTime) : '';
  });
  
  const [svgContent, setSvgContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stylesApplied, setStylesApplied] = useState(false);
  const [classroomStatuses, setClassroomStatuses] = useState<Record<string, ClassroomStatus>>({});
  // On mobile: show menu by default when map isn't displayed, hide when map is displayed
  // If startTime is in URL (e.g., coming back from booking), show map by default on mobile (hide menu)
  const hasStartTimeInUrl = !!searchParams.get('startTime');
  const [showMenu, setShowMenu] = useState<boolean | null>(hasStartTimeInUrl ? false : null); // null = auto based on floor, true/false = manual override
  
  // Pan and zoom state
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const svgContainerRef = useRef<HTMLDivElement>(null);

  // Get today's date in YYYY-MM-DD format for min date
  const today = new Date().toISOString().split('T')[0];

  // Update URL when state changes
  useEffect(() => {
    const params = new URLSearchParams();
    if (wing) {
      params.set('wing', wing);
    }
    if (floor) {
      params.set('floor', floor);
    }
    if (date) {
      params.set('date', date);
    }
    if (startTime) {
      // Convert 12-hour format to 24-hour for URL
      const startTime24 = convertTo24Hour(startTime);
      params.set('startTime', startTime24);
    }
    if (endTime) {
      // Convert 12-hour format to 24-hour for URL
      const endTime24 = convertTo24Hour(endTime);
      params.set('endTime', endTime24);
    }
    
    const newUrl = params.toString() 
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname;
    
    // Only update if URL is different to avoid unnecessary updates
    const currentUrl = window.location.pathname + window.location.search;
    if (newUrl !== currentUrl) {
      // Use replace to avoid adding to browser history for every change
      router.replace(newUrl, { scroll: false });
    }
  }, [wing, floor, date, startTime, endTime, router]);


  // Get floor number from floor string
  const getFloorNumber = (floorStr: string): number | null => {
    if (floorStr === 'Level 1') return 1;
    if (floorStr === 'Level 2') return 2;
    if (floorStr === 'Level 3') return 3;
    return null;
  };

  // Fetch SVG when floor is selected
  useEffect(() => {
    if (!floor) {
      setSvgContent('');
      setLoading(false);
      return;
    }

    const floorNum = getFloorNumber(floor);
    if (!floorNum) return;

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
        setStylesApplied(false);
        // Don't reset classroom statuses - the availability check will re-run
        // when svgContent changes (if date/startTime are set)
      })
      .catch(err => {
        console.error('❌ SVG fetch error:', err);
        setError(err.message);
        setLoading(false);
      });
  }, [floor]);

  // Check classroom availability when time is selected
  // Also depends on svgContent to re-run when SVG loads from URL params
  useEffect(() => {
    if (!floor || !date || !startTime) {
      setClassroomStatuses({});
      return;
    }

    // Wait for SVG to load before checking availability (needed when loading from URL params)
    if (!svgContent) {
      return;
    }

    const floorNum = getFloorNumber(floor);
    if (!floorNum) return;

    const classrooms = getClassroomsForFloor(floorNum);
    const startTime24 = convertTo24Hour(startTime);
    const endTime24 = endTime ? convertTo24Hour(endTime) : null;
    
    // If no end time, use 30-minute block
    const effectiveEndTime = endTime24 || (() => {
      const [hours, mins] = startTime24.split(':').map(Number);
      const totalMinutes = hours * 60 + mins + 30;
      const newHours = Math.floor(totalMinutes / 60);
      const newMins = totalMinutes % 60;
      return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
    })();

    const checkAvailability = async () => {
      const statuses: Record<string, ClassroomStatus> = {};
      
      for (const roomId of classrooms) {
        // Check if there's a class in progress
        const scheduledClasses = getScheduledClassesForDate(roomId, date);
        const hasClassInProgress = scheduledClasses.some(cls => 
          timeOverlaps(startTime24, effectiveEndTime, cls.start, cls.end)
        );

        if (hasClassInProgress) {
          statuses[roomId.toLowerCase()] = 'in-progress';
        } else {
          // Check if the time slot is available
          const isAvailable = await isTimeSlotAvailable(roomId, date, startTime24, effectiveEndTime);
          if (isAvailable) {
            statuses[roomId.toLowerCase()] = 'available';
          }
        }
      }
      
      setClassroomStatuses(statuses);
    };

    checkAvailability();
  }, [floor, date, startTime, endTime, svgContent]);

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
      case 'in-progress':
        return {
          fill: 'rgba(239, 68, 68, 0.4)',
          stroke: 'rgba(239, 68, 68, 0.8)',
          hover: 'rgba(239, 68, 68, 0.6)'
        };
    }
  };

  // Helper function to apply styles to a single classroom (without event listeners)
  const applyBasicStylesToClassroom = (id: string, status: ClassroomStatus) => {
    const classroom = document.getElementById(id);
    if (!classroom) return false;

    const color = getClassroomColor(status);
    
    // Apply styles
    classroom.style.fill = color.fill;
    classroom.style.stroke = color.stroke;
    classroom.style.strokeWidth = '0.5';
    classroom.style.transition = 'fill 0.2s ease';
    classroom.dataset.status = status;
    
    if (status === 'available') {
      classroom.style.cursor = 'pointer';
      classroom.style.pointerEvents = 'auto';
    } else {
      classroom.style.cursor = 'not-allowed';
      classroom.style.pointerEvents = 'none';
    }
    
    return true;
  };

  // Memoize the SVG HTML object to prevent re-renders when state changes
  const svgHtml = useMemo(() => {
    return svgContent ? { __html: svgContent } : { __html: '' };
  }, [svgContent]);

  // Apply classroom styles with retry logic
  useEffect(() => {
    if (!svgContent) return;

    const applyStylesToClassroom = (id: string, status: ClassroomStatus) => {
      const classroom = document.getElementById(id);
      if (!classroom) return false;

      const color = getClassroomColor(status);
      
      // Apply styles
      classroom.style.fill = color.fill;
      classroom.style.stroke = color.stroke;
      classroom.style.strokeWidth = '0.5';
      classroom.style.transition = 'fill 0.2s ease';
      
      // Store status in data attribute for click handler to check
      classroom.dataset.status = status;
      
      // Only make available (green) classrooms clickable
      if (status === 'available') {
        classroom.style.cursor = 'pointer';
        classroom.style.pointerEvents = 'auto';
        
        // Only add event listeners once
        if (!classroom.dataset.listenersAdded) {
          classroom.dataset.listenersAdded = 'true';
          
          classroom.addEventListener('mouseenter', function() {
            // Only show hover effect if still available
            if (this.dataset.status === 'available') {
              this.style.fill = color.hover;
            }
          });
          
          classroom.addEventListener('mouseleave', function() {
            const currentStatus = this.dataset.status as ClassroomStatus;
            if (currentStatus) {
              const currentColor = getClassroomColor(currentStatus);
              this.style.fill = currentColor.fill;
            }
          });
          
          classroom.addEventListener('click', (e) => {
            e.stopPropagation();
            
            // Only allow navigation if classroom is available
            if (classroom.dataset.status !== 'available') {
              return;
            }
            
            const roomId = id.toUpperCase();
            
            // Build query parameters for /book page
            const params = new URLSearchParams();
            params.set('room', roomId);
            
            if (date) {
              params.set('date', date);
            }
            
            if (startTime) {
              const startTime24 = convertTo24Hour(startTime);
              params.set('startTime', startTime24);
            }
            
            if (endTime) {
              const endTime24 = convertTo24Hour(endTime);
              params.set('endTime', endTime24);
            }
            
            router.push(`/book?${params.toString()}`);
          });
        }
      } else {
        // For in-progress (red) classrooms, make them non-clickable
        classroom.style.cursor = 'not-allowed';
        classroom.style.pointerEvents = 'none';
      }
      
      return true;
    };

    let retries = 0;
    const maxRetries = 10;

    const applyStyles = () => {
      let allApplied = true;
      let anyApplied = false;

      Object.entries(classroomStatuses).forEach(([id, status]) => {
        const applied = applyStylesToClassroom(id, status);
        if (!applied) {
          allApplied = false;
          console.log(`✗ Could not find element with id: ${id}`);
        } else {
          anyApplied = true;
          console.log(`✓ Applied styles to ${id}`);
        }
      });

      if (anyApplied && Object.keys(classroomStatuses).length > 0) {
        setStylesApplied(true);
        console.log('✓ Classroom styles applied successfully');
      } else if (retries < maxRetries && Object.keys(classroomStatuses).length > 0) {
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

    // Use MutationObserver to watch for SVG changes and reapply styles
    const svgWrapper = document.getElementById('svg-wrapper');
    if (svgWrapper) {
      const observer = new MutationObserver(() => {
        // When SVG content changes, reapply styles
        if (Object.keys(classroomStatuses).length > 0) {
          setTimeout(applyStyles, 50);
          setTimeout(applyStyles, 200);
        }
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
  }, [svgContent, classroomStatuses, pathname]);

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

  // Calculate time difference in minutes between two times (12-hour format)
  const calculateTimeDifference = (time1: string, time2: string): number => {
    if (!time1 || !time2) return 0;
    
    const time1_24 = convertTo24Hour(time1);
    const time2_24 = convertTo24Hour(time2);
    
    const [hours1, mins1] = time1_24.split(':').map(Number);
    const [hours2, mins2] = time2_24.split(':').map(Number);
    
    const totalMinutes1 = hours1 * 60 + mins1;
    const totalMinutes2 = hours2 * 60 + mins2;
    
    return totalMinutes2 - totalMinutes1;
  };

  // Add minutes to a time string (12-hour format)
  const addMinutes = (time12: string, minutes: number): string => {
    if (!time12) return '';
    
    const time24 = convertTo24Hour(time12);
    const [hours, mins] = time24.split(':').map(Number);
    const totalMinutes = hours * 60 + mins + minutes;
    const newHours = Math.floor(totalMinutes / 60);
    const newMins = totalMinutes % 60;
    const newTime24 = `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
    
    // Convert back to 12-hour format
    return convertTo12Hour(newTime24);
  };

  // Add 30 minutes to a time string (12-hour format)
  const add30Minutes = (time12: string): string => {
    return addMinutes(time12, 30);
  };

  const [endTimeManuallySet, setEndTimeManuallySet] = useState(false);

  const handleStartTimeChange = (value: string) => {
    const previousStartTime = startTime;
    setStartTime(value);
    
    if (value) {
      // If there was a previous start time and end time, preserve the duration
      if (previousStartTime && endTime) {
        const duration = calculateTimeDifference(previousStartTime, endTime);
        if (duration > 0) {
          // Preserve the duration by adding it to the new start time
          const newEndTime = addMinutes(value, duration);
          setEndTime(newEndTime);
          setEndTimeManuallySet(true); // Preserve manual setting status
        } else {
          // If duration was invalid, just add 30 minutes
          const newEndTime = add30Minutes(value);
          setEndTime(newEndTime);
          setEndTimeManuallySet(false);
        }
      } else {
        // No previous end time or start time, just add 30 minutes
        const newEndTime = add30Minutes(value);
        setEndTime(newEndTime);
        setEndTimeManuallySet(false);
      }
    } else {
      setEndTime('');
      setEndTimeManuallySet(false);
    }
  };

  // Check if a date is a weekend
  const isWeekend = (dateStr: string): boolean => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6;
  };

  // Filter end time options to only show times after start time
  const filteredEndTimeOptions = useMemo(() => {
    if (!startTime) return TIME_OPTIONS;
    
    const startTime24 = convertTo24Hour(startTime);
    return TIME_OPTIONS.filter(time => {
      const time24 = convertTo24Hour(time);
      return time24 > startTime24;
    });
  }, [startTime]);

  // Validate that end time is after start time
  useEffect(() => {
    if (startTime && endTime) {
      const startTime24 = convertTo24Hour(startTime);
      const endTime24 = convertTo24Hour(endTime);
      if (endTime24 <= startTime24) {
        setError('Start time must be before end time');
      } else {
        // Clear the error when times are valid
        setError(null);
      }
    }
  }, [startTime, endTime]);

  // Auto-hide menu when endTime is manually selected (not auto-calculated)
  // But allow manual override after that
  useEffect(() => {
    if (endTime && endTimeManuallySet && showMenu === null) {
      setShowMenu(false);
    }
  }, [endTime, endTimeManuallySet]);

  // Determine if menu should be shown on mobile
  // Manual toggle takes precedence, otherwise auto-hide if endTime is manually set, otherwise show
  const shouldShowMenu = showMenu !== null ? showMenu : (endTime && endTimeManuallySet ? false : true);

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
          top: 85px; /* Account for mobile top nav (logo) */
          left: 0;
          right: 0;
          bottom: 80px; /* Account for mobile bottom nav */
          touch-action: none;
        }
        @media (min-width: 768px) {
          .map-page-container {
            top: 90px; /* Account for desktop top nav */
            bottom: 36px; /* Account for desktop footer */
          }
        }
      `}} />
      <div className="map-page-container flex flex-col w-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
        {/* Mobile Menu Toggle Button - Only visible on mobile, centered */}
        {floor && (
          <div className="md:hidden fixed top-20 left-1/2 transform -translate-x-1/2 z-50">
            <button
              onClick={() => setShowMenu(!shouldShowMenu)}
              className="bg-white rounded-lg shadow-lg px-4 py-2 border border-slate-200 flex items-center gap-2"
              style={{ color: 'var(--color-primary)' }}
              aria-label={shouldShowMenu ? 'Show map' : 'Show menu'}
            >
              {shouldShowMenu ? (
                <>
                  <CaretDown size={20} weight="bold" />
                  <span className="text-sm font-medium">Show map</span>
                </>
              ) : (
                <>
                  <CaretUp size={20} weight="bold" />
                  <span className="text-sm font-medium">Show menu</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Selection Controls */}
        <div className={`
          bg-white border-b border-slate-200 px-4 sm:px-6 py-4 shadow-sm flex-shrink-0
          md:relative
          fixed top-[85px] left-0 right-0 z-40 md:top-0
          ${shouldShowMenu ? 'block' : 'hidden md:block'}
          max-h-[calc(100vh-165px)] md:max-h-none overflow-y-auto
        `}>
          <div className="max-w-6xl mx-auto">
            {/* Mobile Title */}
            <div className="md:hidden mb-4">
              <h1 className="text-xl font-bold" style={{ color: 'var(--color-primary)' }}>
                Classroom Map
              </h1>
            </div>
            
            {/* Desktop Title */}
            <h1 className="hidden md:block text-xl sm:text-2xl font-bold mb-4" style={{ color: 'var(--color-primary)' }}>
              Classroom Map
            </h1>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Wing Selection */}
              <div>
                <label
                  htmlFor="wing"
                  className="block text-sm font-semibold mb-2"
                  style={{ color: 'var(--color-text)' }}
                >
                  <House size={16} className="inline mr-1" />
                  Wing
                </label>
                <select
                  id="wing"
                  value={wing}
                  onChange={(e) => {
                    setWing(e.target.value);
                    if (e.target.value !== 'D-Wing') {
                      setFloor('');
                      setDate('');
                      setStartTime('');
                      setEndTime('');
                    }
                  }}
                  className="w-full px-4 py-2 rounded-lg border transition"
                  style={{
                    backgroundColor: 'var(--color-bg)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                >
                  <option value="">Select a wing</option>
                  {WINGS.map((w) => (
                    <option
                      key={w}
                      value={w}
                      disabled={!AVAILABLE_WINGS.includes(w as typeof AVAILABLE_WINGS[number])}
                      style={{
                        color: !AVAILABLE_WINGS.includes(w as typeof AVAILABLE_WINGS[number]) 
                          ? '#999' 
                          : 'var(--color-text)'
                      }}
                    >
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              {/* Floor Selection - Only show if D-Wing is selected */}
              {wing === 'D-Wing' && (
                <div>
                  <label
                    htmlFor="floor"
                    className="block text-sm font-semibold mb-2"
                    style={{ color: 'var(--color-text)' }}
                  >
                    Floor
                  </label>
                  <select
                    id="floor"
                    value={floor}
                    onChange={(e) => {
                      setFloor(e.target.value);
                      setDate('');
                      setStartTime('');
                      setEndTime('');
                    }}
                    className="w-full px-4 py-2 rounded-lg border transition"
                    style={{
                      backgroundColor: 'var(--color-bg)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  >
                    <option value="">Select a floor</option>
                    {FLOORS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Date Input - Only show if floor is selected */}
              {floor && (
                <div>
                  <label
                    htmlFor="date"
                    className="block text-sm font-semibold mb-2"
                    style={{ color: 'var(--color-text)' }}
                  >
                    <Calendar size={16} className="inline mr-1" />
                    Date (Optional)
                  </label>
                  <input
                    type="date"
                    id="date"
                    value={date}
                    min={today}
                    onChange={(e) => {
                      const selectedDate = e.target.value;
                      if (selectedDate && isWeekend(selectedDate)) {
                        setDate('');
                        setError('The building is closed on weekends. Please select a weekday.');
                      } else {
                        setDate(selectedDate);
                        setError(null);
                      }
                    }}
                    className="w-full px-4 py-2 rounded-lg border transition"
                    style={{
                      backgroundColor: 'var(--color-bg)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  />
                </div>
              )}

              {/* Start Time Dropdown - Only show if floor is selected */}
              {floor && (
                <div>
                  <label
                    htmlFor="startTime"
                    className="block text-sm font-semibold mb-2"
                    style={{ color: 'var(--color-text)' }}
                  >
                    <Clock size={16} className="inline mr-1" />
                    Start Time (Optional)
                  </label>
                  <select
                    id="startTime"
                    value={startTime}
                    onChange={(e) => handleStartTimeChange(e.target.value)}
                    disabled={!date}
                    className="w-full px-4 py-2 rounded-lg border transition disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: 'var(--color-bg)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  >
                    <option value="">Select start time</option>
                    {TIME_OPTIONS.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* End Time Dropdown - Only show if floor is selected */}
              {floor && (
                <div>
                  <label
                    htmlFor="endTime"
                    className="block text-sm font-semibold mb-2"
                    style={{ color: 'var(--color-text)' }}
                  >
                    <Clock size={16} className="inline mr-1" />
                    End Time (Optional)
                  </label>
                  <select
                    id="endTime"
                    value={endTime}
                    onChange={(e) => {
                      const selectedEndTime = e.target.value;
                      // Validate: end time must be after start time
                      if (selectedEndTime && startTime) {
                        const startTime24 = convertTo24Hour(startTime);
                        const endTime24 = convertTo24Hour(selectedEndTime);
                        if (endTime24 <= startTime24) {
                          // Invalid selection, don't update
                          return;
                        }
                      }
                      setEndTime(selectedEndTime);
                      setEndTimeManuallySet(!!selectedEndTime); // Mark as manually set if a value is selected
                    }}
                    disabled={!date}
                    className="w-full px-4 py-2 rounded-lg border transition disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: 'var(--color-bg)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  >
                    <option value="">Select end time</option>
                    {filteredEndTimeOptions.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div
                className="mt-4 p-3 rounded-lg text-sm"
                style={{
                  backgroundColor: '#fee',
                  border: '1px solid #fcc',
                  color: '#c33',
                }}
              >
                {error}
              </div>
            )}

            {/* Legend - Only show if map is displayed */}
            {svgContent && (
              <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm mt-4">
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 rounded border-2" style={{ 
                    backgroundColor: 'rgba(34, 197, 94, 0.4)', 
                    borderColor: 'rgba(34, 197, 94, 0.8)' 
                  }}></div>
                  <span className="font-medium" style={{ color: 'var(--color-text)' }}>Free</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 rounded border-2" style={{ 
                    backgroundColor: 'rgba(239, 68, 68, 0.4)', 
                    borderColor: 'rgba(239, 68, 68, 0.8)' 
                  }}></div>
                  <span className="font-medium" style={{ color: 'var(--color-text)' }}>In Progress</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu Overlay - Dark backdrop when menu is open */}
        {shouldShowMenu && floor && (
          <div
            className="md:hidden fixed top-[85px] left-0 right-0 bottom-0 bg-black/50 z-30"
            onClick={() => setShowMenu(false)}
            aria-hidden="true"
          />
        )}

        {/* Map Container - Takes remaining space */}
        {!floor ? (
          <div className="flex-1 flex items-center justify-center md:mt-0 mt-0" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
            <div className="text-center p-8">
              <p className="text-lg" style={{ color: 'var(--color-text-muted)' }}>
                Please select a wing and floor to view the map
              </p>
            </div>
          </div>
        ) : loading ? (
          <div className="flex-1 flex items-center justify-center md:mt-0 mt-0" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 mx-auto mb-4" style={{ borderColor: 'var(--color-primary)' }}></div>
              <p className="font-medium" style={{ color: 'var(--color-text)' }}>Loading floor plan...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center p-4 md:mt-0 mt-0" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
            <div className="bg-red-50 border-2 border-red-200 rounded-xl p-8 max-w-md">
              <div className="text-red-600 text-4xl mb-4">⚠️</div>
              <h2 className="text-red-900 font-bold text-xl mb-2">Error Loading Map</h2>
              <p className="text-red-800 mb-4">{error}</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 relative overflow-hidden bg-slate-50 md:mt-0 mt-0">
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

export default function InteractiveMapPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-full w-full bg-slate-50 overflow-hidden">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading map...</p>
        </div>
      </div>
    }>
      <InteractiveMapPageContent />
    </Suspense>
  );
}
