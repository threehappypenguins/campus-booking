  export interface TimeSlot {
    start: string; // HH:MM format (24hr)
    end: string;
  }

  export interface ClassSession {
    courseCode: string; // e.g., "ISEC-2023-700-700-1"
    courseName: string; // e.g., "Exploits I"
    instructor: string;
    room: string; // e.g., "D313", "D317", "VIRTUAL"
    daysOfWeek: number[]; // Array of days: 0=Sunday, 1=Monday, etc.
    timeSlot: TimeSlot;
    startDate: string; // YYYY-MM-DD
    endDate: string; // YYYY-MM-DD
  }

  export interface Classroom {
    id: string; // e.g., "D313"
    name: string;
    capacity?: number;
    building: string;
  }

  export interface AvailabilitySlot {
    room: string;
    date: string; // YYYY-MM-DD
    availableSlots: TimeSlot[];
  }

  // All physical classrooms from the schedule
  export const CLASSROOMS: Classroom[] = [
    { id: "D313", name: "D313", building: "ITC" },
    { id: "D317", name: "D317", building: "ITC" },
    { id: "D327", name: "D327", building: "ITC" },
    { id: "D325", name: "D325", building: "ITC" },
    { id: "D125", name: "D125", building: "ITC" },
    { id: "D127", name: "D127", building: "ITC" },
    { id: "D124", name: "D124", building: "ITC" },
    { id: "D212", name: "D212", building: "ITC" },
    { id: "D213", name: "D213", building: "ITC" },
    { id: "D227", name: "D227", building: "ITC" },
    { id: "D225", name: "D225", building: "ITC" },
    { id: "D251", name: "D251", building: "ITC" },
    { id: "D312", name: "D312", building: "ITC" },
    { id: "D316", name: "D316", building: "ITC" },
    { id: "D209", name: "D209", building: "ITC" },
    { id: "D210", name: "D210", building: "ITC" },
    { id: "D315", name: "D315", building: "ITC" },
    { id: "D126", name: "D126", building: "ITC" },
  ];

  // Operating hours for the building
  // Mon-Fri: 6:00 AM - 9:30 PM (06:00-21:30)
  // Sat: 8:00 AM - 4:00 PM (08:00-16:00)
  // Sun: Closed
  export const BUILDING_HOURS = {
    daysOpen: [1, 2, 3, 4, 5, 6], // Monday-Saturday
    getHours: (dayOfWeek: number): { start: string; end: string } | null => {
      if (dayOfWeek === 0) { // Sunday - closed
        return null;
      }
      if (dayOfWeek === 6) { // Saturday
        return { start: "08:00", end: "16:00" };
      }
      // Monday-Friday (1-5)
      return { start: "06:00", end: "21:30" };
    },
    // Legacy support - defaults to Monday-Friday hours
    start: "06:00",
    end: "21:30",
  };