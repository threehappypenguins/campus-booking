// lib/scheduleData.ts
import { ClassSession } from './types';

// Complete parsed schedule from the PDF for Winter Term 2026 (1/5/2026 - 4/15/2026)
// Day of week mapping: 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday
export const SCHEDULE_DATA: ClassSession[] = [
  // ==================== INSTI-CYBR-W1 (I0091) - D313 ====================
  {
    courseCode: "ISEC-2023-700-700-1",
    courseName: "Exploits I",
    instructor: "Beard, Bryan",
    room: "D313",
    daysOfWeek: [1, 3, 5], // Monday, Wednesday, Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ISEC-2022-700-700-1",
    courseName: "Firewall, VPNs, IPS, Endpoint",
    instructor: "O'Brien, Shawn",
    room: "D313",
    daysOfWeek: [1, 3], // Monday, Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ISEC-2024-700-700-1",
    courseName: "Risk Management",
    instructor: "Munday, Russell",
    room: "D313",
    daysOfWeek: [1, 3], // Monday, Wednesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-2022-700-700-1",
    courseName: "Linux Scripting",
    instructor: "McLeod, Ronald",
    room: "D313",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-2020-700-700-1",
    courseName: "Windows Security",
    instructor: "Munday, Russell",
    room: "D313",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2701-703-703-1",
    courseName: "Professional Practice for IT I",
    instructor: "Scarfone, Marc",
    room: "D313",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-2022-700-700-2",
    courseName: "Linux Scripting",
    instructor: "McLeod, Ronald",
    room: "D313",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-2020-700-700-2",
    courseName: "Windows Security",
    instructor: "Munday, Russell",
    room: "D313",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-CYBR-W2 (I0075) - D317 ====================
  {
    courseCode: "ISEC-3078-700-700-1",
    courseName: "Incidence Handling Response",
    instructor: "McLeod, Ronald",
    room: "D317",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ISEC-3080-700-700-1",
    courseName: "Enterprise Security",
    instructor: "McLeod, Ronald",
    room: "D317",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ISEC-3079-700-700-1",
    courseName: "Penetration Testing",
    instructor: "Munday, Russell",
    room: "D317",
    daysOfWeek: [1, 3], // Monday, Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ISEC-3077-700-700-1",
    courseName: "Attack Vectors and Techniques",
    instructor: "McLeod, Ronald",
    room: "D317",
    daysOfWeek: [1, 3], // Monday, Wednesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2703-706-706-1",
    courseName: "Prof Practice for IT III",
    instructor: "Munday, Russell",
    room: "D317",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3000-707-707-1",
    courseName: "Capstone",
    instructor: "Munday, Russell",
    room: "D317",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3000-707-707-1",
    courseName: "Capstone",
    instructor: "Munday, Russell",
    room: "D317",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ISEC-3078-700-700-2",
    courseName: "Incidence Handling Response",
    instructor: "McLeod, Ronald",
    room: "D317",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ISEC-3080-700-700-2",
    courseName: "Enterprise Security",
    instructor: "McLeod, Ronald",
    room: "D317",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITAI-W1 (I0034) - D327 ====================
  {
    courseCode: "PROG-5135-700-700-1",
    courseName: "Programming for AI II",
    instructor: "Tsaltas, Dean",
    room: "D327",
    daysOfWeek: [1, 3, 5], // Monday, Wednesday, Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-5115-700-700-1",
    courseName: "Neural Networks",
    instructor: "Tsaltas, Dean",
    room: "D327",
    daysOfWeek: [1, 3, 5], // Monday, Wednesday, Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "WEBD-5020-700-700-2",
    courseName: "Collaborative Tools",
    instructor: "Crocker, Michael",
    room: "D327",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-5111-700-700-2",
    courseName: "Topics in AI II",
    instructor: "Crocker, Michael",
    room: "D327",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITDA-W1 (I0117) ====================
  {
    courseCode: "PROG-1400-701-701-1",
    courseName: "Intro Obj Oriented Programming",
    instructor: "Abu Baker, Yousef",
    room: "D125",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2701-701-701-1",
    courseName: "Professional Practice for IT I",
    instructor: "Scarfone, Marc",
    room: "D125",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "8:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-1000-702-702-1",
    courseName: "Operating Systems - Linux",
    instructor: "Verge, Todd",
    room: "D125",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2700-701-701-3",
    courseName: "Client Side Programming",
    instructor: "Marques, Delano",
    room: "D127",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-4002-701-701-1",
    courseName: "Transactional DB Programming",
    instructor: "Campanis, George",
    room: "D227",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-2104-701-701-1",
    courseName: "Business Analysis Essentials",
    instructor: "Smith, Ryan",
    room: "D213",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITDA-W2 (I0208) ====================
  {
    courseCode: "INET-3700-700-700-2",
    courseName: "Server OS and Scripting",
    instructor: "Im, Cheolsoon",
    room: "D227",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-2035-700-700-1",
    courseName: "Intro to Machine Learning",
    instructor: "Campanis, George",
    room: "D124",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3090-700-700-1",
    courseName: "Applied Data Analytics",
    instructor: "Campanis, George",
    room: "D125",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2703-703-703-1",
    courseName: "Prof Practice for IT III",
    instructor: "TBA-IT-Unassigned-2, TBA-IT-Unassigned",
    room: "D124",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3085-700-700-2",
    courseName: "Data Security",
    instructor: "Im, Cheolsoon",
    room: "D125",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3090-700-700-2",
    courseName: "Applied Data Analytics",
    instructor: "Campanis, George",
    room: "D212",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3000-701-701-2",
    courseName: "Capstone",
    instructor: "Campanis, George",
    room: "D127",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITDB-W1 (I0118) - D312 ====================
  {
    courseCode: "PROG-1400-700-700-1",
    courseName: "Intro Obj Oriented Programming",
    instructor: "Kuzniar, Carson",
    room: "D312",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-1400-700-700-1",
    courseName: "Intro Obj Oriented Programming",
    instructor: "Kuzniar, Carson",
    room: "D312",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2701-700-700-1",
    courseName: "Professional Practice for IT I",
    instructor: "Scarfone, Marc",
    room: "D312",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-2700-700-700-1",
    courseName: "IT Project QA",
    instructor: "Mahoney, David",
    room: "D312",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-4002-700-700-1",
    courseName: "Transactional DB Programming",
    instructor: "Im, Cheolsoon",
    room: "D312",
    daysOfWeek: [2, 5], // Tuesday, Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-1000-701-701-1",
    courseName: "Operating Systems - Linux",
    instructor: "Street, Paul",
    room: "D312",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-2303-700-700-1",
    courseName: "Database Administration Core",
    instructor: "Street, Paul",
    room: "D312",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-2303-700-700-1",
    courseName: "Database Administration Core",
    instructor: "Street, Paul",
    room: "D312",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-2700-700-700-2",
    courseName: "IT Project QA",
    instructor: "Mahoney, David",
    room: "D312",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-1000-701-701-2",
    courseName: "Operating Systems - Linux",
    instructor: "Street, Paul",
    room: "D312",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-2303-700-700-2",
    courseName: "Database Administration Core",
    instructor: "Street, Paul",
    room: "D312",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITDB-W2 (I0051) - D213 ====================
  {
    courseCode: "DBAS-3085-701-701-1",
    courseName: "Data Security",
    instructor: "Im, Cheolsoon",
    room: "D213",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3035-700-700-1",
    courseName: "Information Systems Design",
    instructor: "Im, Cheolsoon",
    room: "D213",
    daysOfWeek: [3, 4], // Wednesday, Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3080-700-700-1",
    courseName: "Database Backup and Recovery",
    instructor: "Street, Paul",
    room: "D213",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3025-700-700-1",
    courseName: "Information Governance",
    instructor: "Street, Paul",
    room: "D213",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2703-704-704-1",
    courseName: "Prof Practice for IT III",
    instructor: "Kuzniar, Carson",
    room: "D213",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3085-701-701-2",
    courseName: "Data Security",
    instructor: "Im, Cheolsoon",
    room: "D213",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3080-700-700-2",
    courseName: "Database Backup and Recovery",
    instructor: "Street, Paul",
    room: "D213",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3025-700-700-2",
    courseName: "Information Governance",
    instructor: "Street, Paul",
    room: "D213",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3000-704-704-2",
    courseName: "Capstone",
    instructor: "Kuzniar, Carson",
    room: "D213",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-3080-700-700-3",
    courseName: "Database Backup and Recovery",
    instructor: "Street, Paul",
    room: "D213",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3000-704-704-1",
    courseName: "Capstone",
    instructor: "Kuzniar, Carson",
    room: "D213",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITPR-Jan-W1 (I0110) ====================
  {
    courseCode: "OSYS-1200-700-700-1",
    courseName: "Intro Windows Administration",
    instructor: "MacDonald, John",
    room: "D212",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-1700-700-700-1",
    courseName: "Logic and Programming",
    instructor: "Farran, Leonardo",
    room: "D125",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-1700-700-700-2",
    courseName: "Logic and Programming",
    instructor: "Farran, Leonardo",
    room: "D227",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-1007-700-700-1",
    courseName: "Data Fundamentals",
    instructor: "MacDonald, John",
    room: "D125",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-1027-700-700-1",
    courseName: "Intro to Networking & Security",
    instructor: "Verge, Todd",
    room: "D127",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-1027-700-700-2",
    courseName: "Intro to Networking & Security",
    instructor: "Verge, Todd",
    room: "D225",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "WEBD-1000-702-702-2",
    courseName: "Website Development",
    instructor: "MacDonald, John",
    room: "D126",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITPR-Jan-W2 (I0231) ====================
  {
    courseCode: "INFT-2100-700-700-2",
    courseName: "Project Management",
    instructor: "Farran, Leonardo",
    room: "D124",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2100-700-700-1",
    courseName: "Programming C++",
    instructor: "Russell, David",
    room: "D227",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2100-700-700-2",
    courseName: "Programming C++",
    instructor: "Russell, David",
    room: "D127",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2200-700-700-1",
    courseName: "Advanced Topics in Programming",
    instructor: "Abu Baker, Yousef",
    room: "D225",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INET-2005-700-700-2",
    courseName: "Web Application Programming I",
    instructor: "Trumbull, Michael",
    room: "D327",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INET-2005-700-700-3",
    courseName: "Web Application Programming I",
    instructor: "Trumbull, Michael",
    room: "D124",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITPR-W1-GrA (I0120) ====================
  {
    courseCode: "PROG-2007-700-700-1",
    courseName: "Programming in C",
    instructor: "Shewan, Brian",
    room: "D327",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2007-700-700-2",
    courseName: "Programming in C",
    instructor: "Shewan, Brian",
    room: "D212",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "SAAD-1001-700-700-1",
    courseName: "Intro to Sys Analysis & Design",
    instructor: "Russell, David",
    room: "D125",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "SAAD-1001-700-700-2",
    courseName: "Intro to Sys Analysis & Design",
    instructor: "Russell, David",
    room: "D227",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-1400-702-702-1",
    courseName: "Intro Obj Oriented Programming",
    instructor: "Abu Baker, Yousef",
    room: "D225",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2701-702-702-1",
    courseName: "Professional Practice for IT I",
    instructor: "Scarfone, Marc",
    room: "D225",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-1000-703-703-1",
    courseName: "Operating Systems - Linux",
    instructor: "Smith, Ryan",
    room: "D127",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2700-702-702-1",
    courseName: "Client Side Programming",
    instructor: "Kowalski, Bill",
    room: "D225",
    daysOfWeek: [3, 5], // Wednesday, Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-1400-702-702-2",
    courseName: "Intro Obj Oriented Programming",
    instructor: "Abu Baker, Yousef",
    room: "D225",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-1000-703-703-2",
    courseName: "Operating Systems - Linux",
    instructor: "Smith, Ryan",
    room: "D125",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2700-702-702-2",
    courseName: "Client Side Programming",
    instructor: "Kowalski, Bill",
    room: "D327",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITPR-W1-GrB (I0104) ====================
  {
    courseCode: "PROG-2007-701-701-1",
    courseName: "Programming in C",
    instructor: "Shewan, Brian",
    room: "D227",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "SAAD-1001-703-703-1",
    courseName: "Intro to Sys Analysis & Design",
    instructor: "Russell, David",
    room: "D127",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-1000-704-704-1",
    courseName: "Operating Systems - Linux",
    instructor: "Smith, Ryan",
    room: "D327",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-1400-705-705-1",
    courseName: "Intro Obj Oriented Programming",
    instructor: "Abu Baker, Yousef",
    room: "D227",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2701-706-706-1",
    courseName: "Professional Practice for IT I",
    instructor: "Scarfone, Marc",
    room: "D212",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2700-703-703-1",
    courseName: "Client Side Programming",
    instructor: "Kowalski, Bill",
    room: "D227",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2007-701-701-2",
    courseName: "Programming in C",
    instructor: "Shewan, Brian",
    room: "D225",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "SAAD-1001-703-703-2",
    courseName: "Intro to Sys Analysis & Design",
    instructor: "Russell, David",
    room: "D227",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-1000-704-704-2",
    courseName: "Operating Systems - Linux",
    instructor: "Smith, Ryan",
    room: "D212",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-1400-705-705-2",
    courseName: "Intro Obj Oriented Programming",
    instructor: "Abu Baker, Yousef",
    room: "D212",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2700-703-703-2",
    courseName: "Client Side Programming",
    instructor: "Kowalski, Bill",
    room: "D327",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2700-703-703-3",
    courseName: "Client Side Programming",
    instructor: "Kowalski, Bill",
    room: "D127",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITPR-W2-GrA (I0126) ====================
  {
    courseCode: "INFT-4000-700-700-1",
    courseName: "Special Topics I",
    instructor: "Trumbull, Michael",
    room: "D124",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "09:30", end: "11:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-4000-700-700-2",
    courseName: "Special Topics I",
    instructor: "Trumbull, Michael",
    room: "D124",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2400-700-700-1",
    courseName: "Data Structures",
    instructor: "Shewan, Brian",
    room: "D125",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2400-700-700-2",
    courseName: "Data Structures",
    instructor: "Shewan, Brian",
    room: "D212",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2500-700-700-1",
    courseName: "Windows Programming C#",
    instructor: "Gillespie, Geoff",
    room: "D125",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2500-700-700-2",
    courseName: "Windows Programming C#",
    instructor: "Gillespie, Geoff",
    room: "D227",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2500-700-700-3",
    courseName: "Windows Programming C#",
    instructor: "Gillespie, Geoff",
    room: "D227",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2703-702-702-1",
    courseName: "Prof Practice for IT III",
    instructor: "Penny, Daniel",
    room: "D227",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3075-702-702-1",
    courseName: "Emerging Technologies",
    instructor: "Marques, Delano",
    room: "D125",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3075-702-702-2",
    courseName: "Emerging Technologies",
    instructor: "Marques, Delano",
    room: "D227",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-3300-702-702-3",
    courseName: "Integrated Project for Prog",
    instructor: "Penny, Daniel",
    room: "D124",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-3300-702-702-5",
    courseName: "Integrated Project for Prog",
    instructor: "Penny, Daniel",
    room: "D124",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITPR-W2-GrB (I0240) ====================
  {
    courseCode: "INFT-4000-701-701-1",
    courseName: "Special Topics I",
    instructor: "Trumbull, Michael",
    room: "D225",
    daysOfWeek: [5], // Frdiay
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-4000-701-701-2",
    courseName: "Special Topics I",
    instructor: "Trumbull, Michael",
    room: "D227",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2500-701-701-1",
    courseName: "Windows Programming C#",
    instructor: "Gillespie, Geoff",
    room: "D212",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2400-701-701-1",
    courseName: "Data Structures",
    instructor: "Shewan, Brian",
    room: "D212",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3075-703-703-1",
    courseName: "Emerging Technologies",
    instructor: "Marques, Delano",
    room: "D212",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-3300-705-705-1",
    courseName: "Integrated Project for Prog",
    instructor: "Penny, Daniel",
    room: "D127",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2703-707-707-1",
    courseName: "Prof Practice for IT III",
    instructor: "Penny, Daniel",
    room: "D225",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2500-701-701-2",
    courseName: "Windows Programming C#",
    instructor: "Gillespie, Geoff",
    room: "D227",
    daysOfWeek: [3, 4], // Wednesday, Thursday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2400-701-701-2",
    courseName: "Data Structures",
    instructor: "Shewan, Brian",
    room: "D127",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "12:30", end: "14:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3075-703-703-2",
    courseName: "Emerging Technologies",
    instructor: "Marques, Delano",
    room: "D227",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-3300-705-705-2",
    courseName: "Integrated Project for Prog",
    instructor: "Penny, Daniel",
    room: "D126",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITSM-W1 (I0023) ====================
  {
    courseCode: "NETW-2710-700-700-1",
    courseName: "Intro Cloud & Virtualization",
    instructor: "O'Brien, Shawn",
    room: "D315",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-2710-700-700-1",
    courseName: "Intro Cloud & Virtualization",
    instructor: "O'Brien, Shawn",
    room: "D315",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-1500-700-700-1",
    courseName: "Intro to NOS Administration",
    instructor: "Dutka, Marie",
    room: "D315",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-2700-700-700-1",
    courseName: "Network Infrastructure",
    instructor: "O'Brien, Shawn",
    room: "D315",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-2700-700-700-1",
    courseName: "Network Infrastructure",
    instructor: "O'Brien, Shawn",
    room: "D315",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "HDWR-1700-700-700-1",
    courseName: "Intro to Hardware and Security",
    instructor: "Verge, Todd",
    room: "D209",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2701-704-704-1",
    courseName: "Professional Practice for IT I",
    instructor: "Scarfone, Marc",
    room: "D315",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-1000-705-705-1",
    courseName: "Operating Systems - Linux",
    instructor: "Smith, Ryan",
    room: "D315",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-1500-700-700-2",
    courseName: "Intro to NOS Administration",
    instructor: "Dutka, Marie",
    room: "D315",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-2700-700-700-2",
    courseName: "Network Infrastructure",
    instructor: "O'Brien, Shawn",
    room: "D315",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "HDWR-1700-700-700-2",
    courseName: "Intro to Hardware and Security",
    instructor: "Verge, Todd",
    room: "D210",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-1000-705-705-2",
    courseName: "Operating Systems - Linux",
    instructor: "Smith, Ryan",
    room: "D315",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITSM-W2 (I0129) - D316 ====================
  {
    courseCode: "INFT-3075-700-700-1",
    courseName: "Emerging Technologies",
    instructor: "O'Brien, Shawn",
    room: "D316",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3075-700-700-2",
    courseName: "Emerging Technologies",
    instructor: "O'Brien, Shawn",
    room: "D316",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2703-700-700-1",
    courseName: "Prof Practice for IT III",
    instructor: "Dutka, Marie",
    room: "D316",
    daysOfWeek: [4], // Thuresday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "CSTN-4015-700-700-1",
    courseName: "Help Desk and Customer Support",
    instructor: "Kuzniar, Carson",
    room: "D316",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-3500-700-700-1",
    courseName: "Enterprise Mgmt and Automation",
    instructor: "Dutka, Marie",
    room: "D316",
    daysOfWeek: [3, 5], // Wednesday, Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ISEC-3800-700-700-1",
    courseName: "Advanced Security Analysis",
    instructor: "Dutka, Marie",
    room: "D316",
    daysOfWeek: [1, 5], // Monday, Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3000-703-703-1",
    courseName: "Capstone",
    instructor: "Kuzniar, Carson",
    room: "D316",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "CSTN-4015-700-700-2",
    courseName: "Help Desk and Customer Support",
    instructor: "Kuzniar, Carson",
    room: "D316",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "NETW-3500-700-700-2",
    courseName: "Enterprise Mgmt and Automation",
    instructor: "Dutka, Marie",
    room: "D316",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "INFT-3000-703-703-2",
    courseName: "Capstone",
    instructor: "Kuzniar, Carson",
    room: "D316",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITWP-W1 (I0088) ====================
  {
    courseCode: "OSYS-1000-700-700-1",
    courseName: "Operating Systems - Linux",
    instructor: "Smith, Ryan",
    room: "D212",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2700-700-700-2",
    courseName: "Client Side Programming",
    instructor: "Gouda, Nadia",
    room: "D225",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-2700-700-700-3",
    courseName: "Client Side Programming",
    instructor: "Gouda, Nadia",
    room: "D125",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "OSYS-2040-700-700-1",
    courseName: "Web Hosting Fundamentals",
    instructor: "Kowalski, Bill",
    room: "D212",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "SAAD-1001-702-702-1",
    courseName: "Intro to Sys Analysis & Design",
    instructor: "Russell, David",
    room: "D127",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-1400-704-704-1",
    courseName: "Intro Obj Oriented Programming",
    instructor: "Abu Baker, Yousef",
    room: "D127",
    daysOfWeek: [2], // Tuesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2701-705-705-1",
    courseName: "Professional Practice for IT I",
    instructor: "Scarfone, Marc",
    room: "D225",
    daysOfWeek: [4], // Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-ITWP-W2 (I0020) ====================
  {
    courseCode: "WEBD-3031-700-700-1",
    courseName: "Integrated Project for Web",
    instructor: "Caines, Michael",
    room: "D212",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "WEBD-3027-700-700-1",
    courseName: "Developing for CM Systems",
    instructor: "Kowalski, Bill",
    room: "D126",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ICOM-2703-701-701-1",
    courseName: "Prof Practice for IT III",
    instructor: "Unassigned",
    room: "D213",
    daysOfWeek: [3], // Wednesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "ISEC-2055-700-700-2",
    courseName: "Web Application Security",
    instructor: "MacDonald, John",
    room: "D227",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "WEBD-3030-700-700-2",
    courseName: "Collaborative Tools",
    instructor: "Caines, Michael",
    room: "D225",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "WEBD-3000-700-700-3",
    courseName: "Web Application Programming II",
    instructor: "Trumbull, Michael",
    room: "D125",
    daysOfWeek: [1], // Monday
    timeSlot: { start: "14:30", end: "16:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "WEBD-3000-700-700-1",
    courseName: "Web Application Programming II",
    instructor: "Trumbull, Michael",
    room: "D125",
    daysOfWeek: [5], // Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-BZIA-W1 (I0097) - D325 ====================
  // Weeks 1-7 (Jan 5 - Feb 21)
  {
    courseCode: "DBAS-2103-700-700-1",
    courseName: "Data Provisioning with ETL",
    instructor: "Dolinger, Patrick",
    room: "D325",
    daysOfWeek: [2, 4], // Tuesday, Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-02-21"
  },
  {
    courseCode: "DBAS-5015-700-700-1",
    courseName: "Intro to Data Science",
    instructor: "Dolinger, Patrick",
    room: "D325",
    daysOfWeek: [2, 4], // Tuesday, Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-02-21"
  },
  {
    courseCode: "INFT-4001-700-700-1",
    courseName: "Special Topics II",
    instructor: "Penny, Daniel",
    room: "D325",
    daysOfWeek: [2, 4], // Tuesday, Thursday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  // Weeks 8-14 (Feb 22 - Apr 15)
  {
    courseCode: "DBAS-5020-700-700-1",
    courseName: "Applied Data Science",
    instructor: "Dolinger, Patrick",
    room: "D325",
    daysOfWeek: [2, 4], // Tuesday, Thursday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-02-22",
    endDate: "2026-04-15"
  },
  {
    courseCode: "DBAS-2101-700-700-1",
    courseName: "Data Reporting",
    instructor: "Dolinger, Patrick",
    room: "D325",
    daysOfWeek: [2, 4], // Tuesday, Thursday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-02-22",
    endDate: "2026-04-15"
  },

  // ==================== INSTI-FSAD-W1 (I0176) - D325 ====================
  // All weeks
  {
    courseCode: "ISEC-5010-700-700-1",
    courseName: "Testing and Security",
    instructor: "Tsaltas, Dean",
    room: "D325",
    daysOfWeek: [1, 3], // Monday, Wednesday
    timeSlot: { start: "13:30", end: "15:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  {
    courseCode: "PROG-5016-700-700-1",
    courseName: "Full Stack Programming",
    instructor: "Caines, Michael",
    room: "D325",
    daysOfWeek: [1, 3, 5], // Monday, Wednesday, Friday
    timeSlot: { start: "08:30", end: "10:30" },
    startDate: "2026-01-05",
    endDate: "2026-04-15"
  },
  // Weeks 1-7 (Jan 5 - Feb 21)
  {
    courseCode: "WEBD-5020-701-701-1",
    courseName: "Collaborative Tools",
    instructor: "Crocker, Michael",
    room: "D325",
    daysOfWeek: [1, 3, 5], // Monday, Wednesday, Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-01-05",
    endDate: "2026-02-21"
  },
  // Weeks 8-14 (Feb 22 - Apr 15)
  {
    courseCode: "APPD-5016-700-700-1",
    courseName: "Full Stack Skills Exploration",
    instructor: "Crocker, Michael",
    room: "D325",
    daysOfWeek: [1, 3, 5], // Monday, Wednesday, Friday
    timeSlot: { start: "10:30", end: "12:30" },
    startDate: "2026-02-22",
    endDate: "2026-04-15"
  },
];

// Helper function to check if a class is scheduled on a specific date/time
export function isClassScheduled(
  room: string,
  date: Date,
  startTime: string,
  endTime: string
): boolean {
  const daysOfWeek = date.getDay();
  const dateStr = date.toISOString().split('T')[0];

  return SCHEDULE_DATA.some(session => {
    if (session.room !== room) return false;
    if (!session.daysOfWeek.includes(daysOfWeek)) return false;
    if (dateStr < session.startDate || dateStr > session.endDate) return false;

    return timeOverlaps(
      session.timeSlot.start,
      session.timeSlot.end,
      startTime,
      endTime
    );
  });
}

function timeOverlaps(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  return start1 < end2 && start2 < end1;
}