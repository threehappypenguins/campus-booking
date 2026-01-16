'use client';

import { useEffect, useState, useRef, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { House, Clock, Calendar, CaretDown, CaretUp, X } from 'phosphor-react';
import { isTimeSlotAvailable, getScheduledClassesForDate, timeOverlaps, getDayOfWeek } from '@/lib/availability';
import { BUILDING_HOURS } from '@/lib/types';
import { fetchWithAuth } from '@/lib/api';

type ClassroomStatus = 'available' | 'class' | 'fully_booked' | 'partially_booked';
type ClassroomAvailability = { status: ClassroomStatus; availableWorkstations?: number };

const WINGS = ['A-Wing', 'B-Wing', 'C-Wing', 'D-Wing'] as const;
const AVAILABLE_WINGS = ['D-Wing'] as const;
const FLOORS = ['Level 1', 'Level 2', 'Level 3'] as const;

// Duration options
const DURATION_OPTIONS = [
  { value: '0.5', label: '30 minutes' },
  { value: '1', label: '1 hour' },
  { value: '1.5', label: '1.5 hours' },
  { value: '2', label: '2 hours' },
  { value: '2.5', label: '2.5 hours' },
  { value: '3', label: '3 hours' },
];

// Helper function to check if a date is in the past
const isPastDate = (dateStr: string): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const [year, month, day] = dateStr.split('-').map(Number);
  const checkDate = new Date(year, month - 1, day);
  checkDate.setHours(0, 0, 0, 0);
  
  return checkDate < today;
};

// Helper function to check if time is in the past for today
const isPastTime = (dateStr: string, timeStr: string): boolean => {
  const today = new Date().toISOString().split('T')[0];
  
  if (dateStr !== today) {
    return false; // Future dates are never in the past
  }
  
  const now = new Date();
  const [hour, minute] = timeStr.split(':').map(Number);
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  // Round down to current 30-minute block (e.g., 4:07 -> 4:00, 4:37 -> 4:30)
  const currentBlockMinute = Math.floor(currentMinute / 30) * 30;
  
  if (hour < currentHour) return true;
  // Allow current 30-minute block, only block times before current block are past
  if (hour === currentHour && minute < currentBlockMinute) return true;
  
  return false;
};

// Generate time options based on building hours for the selected date
const generateTimeOptions = (date?: string): string[] => {
  if (!date) return [];
  
  const options: string[] = [];
  const today = new Date().toISOString().split('T')[0];
  const isToday = date === today;
  
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  // Round down to current 30-minute block (e.g., 4:07 -> 4:00, 4:37 -> 4:30)
  const currentBlockMinute = Math.floor(currentMinute / 30) * 30;
  
  // Get building hours for this day
  const dayOfWeek = getDayOfWeek(date);
  const hours = BUILDING_HOURS.getHours(dayOfWeek);
  
  if (!hours) {
    // Building is closed (Sunday)
    return [];
  }
  
  const [startHour, startMinute] = hours.start.split(':').map(Number);
  const [endHour, endMinute] = hours.end.split(':').map(Number);
  
  for (let hour = startHour; hour <= endHour; hour++) {
    const maxMinute = (hour === endHour) ? endMinute : 60;
    for (let minute = (hour === startHour ? startMinute : 0); minute < maxMinute; minute += 30) {
      if (hour === endHour && minute >= endMinute) break;
      
      // Skip past times if today (allow current 30-minute block)
      if (isToday) {
        if (hour < currentHour || (hour === currentHour && minute < currentBlockMinute)) {
          continue;
        }
      }
      
      const hour12 = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      const amPm = hour >= 12 ? 'PM' : 'AM';
      const timeStr = `${hour12}:${String(minute).padStart(2, '0')} ${amPm}`;
      options.push(timeStr);
    }
  }
  return options;
};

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

interface RoomData {
  id: string;
  name: string;
  category: string;
  floor: number;
  workstations?: number | null;
}

interface Booking {
  id: string;
  room_id: string;
  start_time: string;
  end_time: string;
  booking_type: 'workstation' | 'entire_room';
}

function InteractiveMapPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeSearchParams = searchParams ?? new URLSearchParams();
  const pathname = usePathname() ?? '';
  
  // Convert 24-hour format (HH:mm) to 12-hour format for display
  const convertTo12Hour = (time24: string): string => {
    if (!time24) return '';
    const [hours, mins] = time24.split(':').map(Number);
    const hour12 = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
    const amPm = hours >= 12 ? 'PM' : 'AM';
    return `${hour12}:${String(mins).padStart(2, '0')} ${amPm}`;
  };

  // Initialize state from URL parameters
  const [wing, setWing] = useState<string>(safeSearchParams.get('wing') || '');
  const [floor, setFloor] = useState<string>(safeSearchParams.get('floor') || '');
  const [date, setDate] = useState<string>(safeSearchParams.get('date') || '');
  const [startTime, setStartTime] = useState<string>(() => {
    const urlStartTime = safeSearchParams.get('startTime');
    return urlStartTime ? convertTo12Hour(urlStartTime) : '';
  });
  const [duration, setDuration] = useState<string>('0.5');
  
  const [svgContent, setSvgContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stylesApplied, setStylesApplied] = useState(false);
  const [classroomStatuses, setClassroomStatuses] = useState<Record<string, ClassroomAvailability>>({});
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  // On mobile: show menu by default when map isn't displayed, hide when map is displayed
  // If startTime is in URL (e.g., coming back from booking), show map by default on mobile (hide menu)
  const hasStartTimeInUrl = !!safeSearchParams.get('startTime');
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

  // Calculate end time based on start time and duration
  const calculateEndTime = (start: string, durationHours: number): string => {
    if (!start) return '';
    
    const start24 = convertTo24Hour(start);
    const [hours, mins] = start24.split(':').map(Number);
    const totalMinutes = hours * 60 + mins + (durationHours * 60);
    const endHours = Math.floor(totalMinutes / 60);
    const endMins = totalMinutes % 60;
    
    return `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;
  };

  // Generate available time options based on selected date
  const availableTimeOptions = useMemo(() => {
    if (!date) return [];
    return generateTimeOptions(date);
  }, [date]);

  // When date changes, set start time to earliest available
  useEffect(() => {
    if (date && availableTimeOptions.length > 0) {
      // Only auto-set if start time is empty or if it's now invalid
      if (!startTime || !availableTimeOptions.includes(startTime)) {
        setStartTime(availableTimeOptions[0]);
      }
    } else if (!date) {
      setStartTime('');
    }
  }, [date, availableTimeOptions]);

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
    
    const newUrl = params.toString() 
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname;
    
    // Only update if URL is different to avoid unnecessary updates
    const currentUrl = window.location.pathname + window.location.search;
    if (newUrl !== currentUrl) {
      // Use replace to avoid adding to browser history for every change
      router.replace(newUrl, { scroll: false });
    }
  }, [wing, floor, date, startTime, router]);


  // Get floor number from floor string
  const getFloorNumber = (floorStr: string): number | null => {
    if (floorStr === 'Level 1') return 1;
    if (floorStr === 'Level 2') return 2;
    if (floorStr === 'Level 3') return 3;
    return null;
  };

  // Fetch rooms from database when wing changes
  useEffect(() => {
    if (!wing || wing !== 'D-Wing') {
      setRooms([]);
      return;
    }

    const fetchRooms = async () => {
      try {
        const response = await fetchWithAuth(`/api/classrooms?wing=${wing}`);
        const data = await response.json();

        if (data.success) {
          // Combine all room types
          const allRooms = [
            ...(data.data.classrooms || []),
            ...(data.data.labs || []),
            ...(data.data.projectRooms || []),
          ];
          setRooms(allRooms);
        } else {
          console.error('Failed to fetch rooms:', data.message);
          setRooms([]);
        }
      } catch (err) {
        console.error('Error fetching rooms:', err);
        setRooms([]);
      }
    };

    fetchRooms();
  }, [wing]);

  // Fetch SVG when floor is selected
  useEffect(() => {
    if (!floor) {
      setSvgContent('');
      setLoading(false);
      setError(null);
      return;
    }

    // Check if wing is valid (only D-Wing has maps currently)
    if (wing !== 'D-Wing') {
      setSvgContent('');
      setLoading(false);
      setError('This wing does not exist.');
      return;
    }

    const floorNum = getFloorNumber(floor);
    if (!floorNum) {
      setSvgContent('');
      setLoading(false);
      setError('Invalid floor selection.');
      return;
    }

    // Check if floor exists for this wing (by checking if rooms exist for this floor)
    const floorRooms = rooms.filter(room => room.floor === floorNum);
    if (rooms.length > 0 && floorRooms.length === 0) {
      setSvgContent('');
      setLoading(false);
      setError(`Floor ${floorNum} does not exist for ${wing}. Please select a valid floor.`);
      return;
    }

    setLoading(true);
    setError(null);
    
    const svgPath = `/d-wing-${floorNum}.svg`;
    console.log('🔍 Fetching SVG:', svgPath);
    
    fetch(svgPath)
      .then(response => {
        console.log('📡 SVG fetch response:', response.ok);
        if (!response.ok) {
          throw new Error(`Floor plan not available for ${wing} Floor ${floorNum}.`);
        }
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
        setSvgContent('');
      });
  }, [floor, wing, rooms]);

  // Fetch bookings for selected date and wing
  useEffect(() => {
    if (!wing || !date || rooms.length === 0) {
      setBookings([]);
      return;
    }

    const fetchBookings = async () => {
      try {
        const response = await fetchWithAuth(`/api/bookings?date=${date}&wing=${wing}`);
        const data = await response.json();
        if (data.success) {
          setBookings(data.bookings || []);
        } else {
          console.error('Failed to fetch bookings:', data.message);
          setBookings([]);
        }
      } catch (err) {
        console.error('Error fetching bookings:', err);
        setBookings([]);
      }
    };

    fetchBookings();
  }, [wing, date, rooms]);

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

    // Validate that date is not in the past
    if (isPastDate(date)) {
      setError('Cannot search for past dates. Please select today or a future date.');
      setClassroomStatuses({});
      return;
    }

    const startTime24 = convertTo24Hour(startTime);
    
    // Validate that time is not in the past
    if (isPastTime(date, startTime24)) {
      setError('Cannot search for times in the past. Please select a future time.');
      setClassroomStatuses({});
      return;
    }

    // Clear error if validation passes
    setError(null);

    const floorNum = getFloorNumber(floor);
    if (!floorNum || rooms.length === 0) return;

    // Filter rooms by floor
    const floorRooms = rooms.filter(room => room.floor === floorNum);
    const endTime24 = calculateEndTime(startTime, parseFloat(duration));

    const checkAvailability = async () => {
      const statuses: Record<string, ClassroomAvailability> = {};
      
      for (const room of floorRooms) {
        const roomId = room.id;
        // Check if there's a class in progress
        const scheduledClasses = getScheduledClassesForDate(roomId, date);
        const hasClassInProgress = scheduledClasses.some(cls => 
          timeOverlaps(startTime24, endTime24, cls.start, cls.end)
        );

        if (hasClassInProgress) {
          statuses[roomId.toLowerCase()] = { status: 'class' };
          continue;
        }

        const overlappingBookings = bookings.filter(booking => {
          if (booking.room_id !== roomId) return false;
          const bookingStart = booking.start_time.split('T')[1].substring(0, 5);
          const bookingEnd = booking.end_time.split('T')[1].substring(0, 5);
          return timeOverlaps(startTime24, endTime24, bookingStart, bookingEnd);
        });

        const hasEntireRoomBooking = overlappingBookings.some(
          booking => booking.booking_type === 'entire_room'
        );
        if (hasEntireRoomBooking) {
          statuses[roomId.toLowerCase()] = { status: 'fully_booked', availableWorkstations: 0 };
          continue;
        }

        const totalWorkstations = room.workstations || 0;
        if (totalWorkstations > 0) {
          const bookedCount = overlappingBookings.filter(
            booking => booking.booking_type === 'workstation'
          ).length;
          const availableCount = Math.max(totalWorkstations - bookedCount, 0);

          if (bookedCount > 0 && availableCount === 0) {
            statuses[roomId.toLowerCase()] = { status: 'fully_booked', availableWorkstations: 0 };
            continue;
          }
          if (bookedCount > 0 && availableCount < totalWorkstations) {
            statuses[roomId.toLowerCase()] = { status: 'partially_booked', availableWorkstations: availableCount };
            continue;
          }
        } else if (overlappingBookings.length > 0) {
          statuses[roomId.toLowerCase()] = { status: 'fully_booked', availableWorkstations: 0 };
          continue;
        }

        const isBaseAvailable = await isTimeSlotAvailable(roomId, date, startTime24, endTime24);
        if (isBaseAvailable) {
          statuses[roomId.toLowerCase()] = { status: 'available' };
        }
      }
      
      setClassroomStatuses(statuses);
    };

    checkAvailability();
  }, [floor, date, startTime, duration, svgContent, rooms, bookings]);

  // Add wheel event listener with passive: false to allow preventDefault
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

  const getClassroomColor = (status: ClassroomStatus) => {
    switch (status) {
      case 'available':
        return {
          fill: 'rgba(34, 197, 94, 0.4)',
          stroke: 'rgba(34, 197, 94, 0.8)',
          hover: 'rgba(34, 197, 94, 0.6)'
        };
      case 'class':
        return {
          fill: 'rgba(0, 93, 170, 0.4)',
          stroke: 'rgba(0, 93, 170, 0.8)',
          hover: 'rgba(0, 93, 170, 0.6)'
        };
      case 'partially_booked':
        return {
          fill: 'rgba(243, 156, 18, 0.4)',
          stroke: 'rgba(243, 156, 18, 0.85)',
          hover: 'rgba(243, 156, 18, 0.6)'
        };
      case 'fully_booked':
        return {
          fill: 'rgba(231, 76, 60, 0.4)',
          stroke: 'rgba(231, 76, 60, 0.85)',
          hover: 'rgba(231, 76, 60, 0.6)'
        };
    }
  };

  // Memoize the SVG HTML object to prevent re-renders when state changes
  const svgHtml = useMemo(() => {
    return svgContent ? { __html: svgContent } : { __html: '' };
  }, [svgContent]);

  // Apply classroom styles with retry logic
  useEffect(() => {
    if (!svgContent) return;

    const applyStylesToClassroom = (id: string, availability: ClassroomAvailability) => {
      const classroom = document.getElementById(id);
      if (!classroom || !(classroom instanceof SVGElement)) return false;

      const color = getClassroomColor(availability.status);
      
      // Apply styles
      classroom.style.fill = color.fill;
      classroom.style.stroke = color.stroke;
      classroom.style.strokeWidth = '0.5';
      classroom.style.transition = 'fill 0.2s ease';
      
      // Store status in data attribute for click handler to check
      classroom.dataset.status = availability.status;

      const svgElement = classroom.ownerSVGElement;
      const labelId = `availability-${id}`;
      const existingLabel = svgElement?.querySelector(`#${labelId}`) as SVGTextElement | null;

      if (availability.status === 'partially_booked' && availability.availableWorkstations !== undefined) {
        if (svgElement && classroom instanceof SVGGraphicsElement) {
          const bbox = classroom.getBBox();
          const fontSize = Math.max(6, Math.min(14, Math.min(bbox.width, bbox.height) * 0.35));
          const label = existingLabel ?? document.createElementNS('http://www.w3.org/2000/svg', 'text');
          label.setAttribute('id', labelId);
          label.setAttribute('x', `${bbox.x + bbox.width / 2}`);
          label.setAttribute('y', `${bbox.y + bbox.height / 2}`);
          label.setAttribute('text-anchor', 'middle');
          label.setAttribute('dominant-baseline', 'middle');
          label.setAttribute('font-size', `${fontSize}`);
          label.setAttribute('font-weight', '700');
          label.setAttribute('fill', '#ffffff');
          label.setAttribute('pointer-events', 'none');
          label.textContent = String(availability.availableWorkstations);
          if (!existingLabel) {
            svgElement.appendChild(label);
          }
        }
      } else if (existingLabel) {
        existingLabel.remove();
      }
      
      // Only make available or partially booked classrooms clickable
      if (availability.status === 'available' || availability.status === 'partially_booked') {
        classroom.style.cursor = 'pointer';
        classroom.style.pointerEvents = 'auto';
        
        // Only add event listeners once
        if (!classroom.dataset.listenersAdded) {
          classroom.dataset.listenersAdded = 'true';
          
          classroom.addEventListener('mouseenter', function() {
            // Only show hover effect if still clickable
            if (this.dataset.status === 'available' || this.dataset.status === 'partially_booked') {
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
            
            // Only allow navigation if classroom is available or partially booked
            if (classroom.dataset.status !== 'available' && classroom.dataset.status !== 'partially_booked') {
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
            
            const endTime24 = calculateEndTime(startTime, parseFloat(duration));
            if (endTime24) {
              params.set('endTime', endTime24);
            }
            
            router.push(`/book?${params.toString()}`);
          });
        }
      } else {
        // For non-clickable statuses, make them non-interactive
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

      Object.entries(classroomStatuses).forEach(([id, availability]) => {
        const applied = applyStylesToClassroom(id, availability);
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
    setScale(prev => {
      const newScale = Math.min(4, prev * zoomFactor);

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
        setScale(prev => {
          const newScale = Math.min(4, prev * zoomFactor);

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

  // Check if a date is Sunday
  const isSunday = (dateStr: string): boolean => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getDay() === 0;
  };

  // Auto-hide menu when duration is selected
  useEffect(() => {
    if (startTime && showMenu === null) {
      setShowMenu(false);
    }
  }, [startTime]);

  // Determine if menu should be shown on mobile
  // Manual toggle takes precedence, otherwise auto-hide if startTime is set, otherwise show
  const shouldShowMenu = showMenu !== null ? showMenu : (startTime ? false : true);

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
              className="rounded-lg shadow-lg px-4 py-2 border flex items-center gap-2"
              style={{ 
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-primary)' 
              }}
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
        <div 
          className={`
            border-b px-4 sm:px-6 py-4 shadow-sm flex-shrink-0
            md:relative
            fixed top-[85px] left-0 right-0 z-40 md:top-0
            ${shouldShowMenu ? 'block' : 'hidden md:block'}
            max-h-[calc(100vh-165px)] md:max-h-none overflow-y-auto
          `}
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
          }}
        >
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
                        // Preserve date and time when changing wing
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
                      // Preserve date and time when changing floor - availability will re-check automatically
                    }}
                    className="w-full px-4 py-2 rounded-lg border transition"
                    style={{
                      backgroundColor: 'var(--color-surface)',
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
                      if (selectedDate && isSunday(selectedDate)) {
                        setDate('');
                        setError('The building is closed on Sunday. Please select a different day.');
                      } else if (selectedDate && isPastDate(selectedDate)) {
                        setDate('');
                        setError('Cannot search for past dates. Please select today or a future date.');
                      } else {
                        setDate(selectedDate);
                        setError(null);
                      }
                    }}
                    className="w-full px-4 py-2 rounded-lg border transition"
                    style={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  />
                </div>
              )}

              {/* Start Time Dropdown - Only show if date is selected */}
              {floor && date && (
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
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border transition"
                    style={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  >
                    <option value="">Select start time</option>
                    {availableTimeOptions.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Duration Dropdown - Only show if start time is selected */}
              {floor && date && startTime && (
                <div>
                  <label
                    htmlFor="duration"
                    className="block text-sm font-semibold mb-2"
                    style={{ color: 'var(--color-text)' }}
                  >
                    <Clock size={16} className="inline mr-1" />
                    Duration
                  </label>
                  <select
                    id="duration"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border transition"
                    style={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  >
                    {DURATION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div
                className="mt-4 p-3 rounded-lg text-sm border"
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  borderColor: 'var(--color-error)',
                  color: 'var(--color-error)',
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
                  <span className="font-medium" style={{ color: 'var(--color-text)' }}>Available</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 rounded border-2" style={{ 
                    backgroundColor: 'rgba(0, 93, 170, 0.4)', 
                    borderColor: 'rgba(0, 93, 170, 0.8)' 
                  }}></div>
                  <span className="font-medium" style={{ color: 'var(--color-text)' }}>Class in Progress</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 rounded border-2" style={{ 
                    backgroundColor: 'rgba(243, 156, 18, 0.4)', 
                    borderColor: 'rgba(243, 156, 18, 0.85)' 
                  }}></div>
                  <span className="font-medium" style={{ color: 'var(--color-text)' }}>Partially Booked</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 rounded border-2" style={{ 
                    backgroundColor: 'rgba(231, 76, 60, 0.4)', 
                    borderColor: 'rgba(231, 76, 60, 0.85)' 
                  }}></div>
                  <span className="font-medium" style={{ color: 'var(--color-text)' }}>Fully Booked</span>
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
        ) : wing && wing !== 'D-Wing' ? (
          <div className="flex-1 flex items-center justify-center p-4 md:mt-0 mt-0" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
            <div 
            className="border-2 rounded-xl p-8 max-w-md"
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderColor: 'var(--color-error)',
            }}
          >
              <div className="text-4xl mb-4" style={{ color: 'var(--color-error)' }}>⚠️</div>
              <h2 className="font-bold text-xl mb-2" style={{ color: 'var(--color-error)' }}>Wing Not Available</h2>
              <p className="mb-4" style={{ color: 'var(--color-error)' }}>This wing does not exist.</p>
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
            <div 
            className="border-2 rounded-xl p-8 max-w-md"
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderColor: 'var(--color-error)',
            }}
          >
              <div className="text-4xl mb-4" style={{ color: 'var(--color-error)' }}>⚠️</div>
              <h2 className="font-bold text-xl mb-2" style={{ color: 'var(--color-error)' }}>Error Loading Map</h2>
              <p className="mb-4" style={{ color: 'var(--color-error)' }}>{error}</p>
            </div>
          </div>
        ) : (
          <div 
            className="flex-1 relative overflow-hidden md:mt-0 mt-0"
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
                <div 
                  className="absolute bottom-4 sm:bottom-6 right-4 sm:right-6 flex flex-col gap-1 rounded-lg shadow-lg border overflow-hidden z-20 pointer-events-auto"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  <button
                    onClick={handleZoomIn}
                    className="px-3 sm:px-4 py-2 sm:py-3 transition-colors border-b"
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
                      className="w-4 h-4 sm:w-5 sm:h-5" 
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
                    className="px-3 sm:px-4 py-2 sm:py-3 transition-colors"
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--color-bg-muted)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                    title="Zoom out"
                  >
                    <svg 
                      className="w-4 h-4 sm:w-5 sm:h-5" 
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                      style={{ color: 'var(--color-text)' }}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
                    </svg>
                  </button>
                </div>

                {/* Zoom Level Indicator */}
                <div 
                  className="absolute top-4 right-4 sm:right-6 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg shadow-md border z-20 pointer-events-auto"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  <span 
                    className="text-xs sm:text-sm font-semibold"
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
    </>
  );
}

export default function InteractiveMapPage() {
  return (
    <Suspense fallback={
      <div 
        className="flex items-center justify-center h-full w-full overflow-hidden"
        style={{ backgroundColor: 'var(--color-bg-muted)' }}
      >
        <div className="text-center">
          <div 
            className="animate-spin rounded-full h-16 w-16 border-b-4 mx-auto mb-4"
            style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }}
          ></div>
          <p 
            className="font-medium"
            style={{ color: 'var(--color-text)' }}
          >
            Loading map...
          </p>
        </div>
      </div>
    }>
      <InteractiveMapPageContent />
    </Suspense>
  );
}

