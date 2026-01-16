import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';
import { SCHEDULE_DATA } from '@/lib/scheduleData';
import { getDayOfWeek, timeOverlaps } from '@/lib/availability';

interface GrokMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ParsedQuery {
  intent: 'find_room' | 'other';
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  needsWorkstation: boolean;
  roomType: 'Classroom' | 'Lab' | 'Project Room' | null;
  wing: string | null;
  hasProjector: boolean;
  isPrivate: boolean | null;
}

interface AvailableRoom {
  id: string;
  room_number: string;
  floor: number | string;
  wing: string;
  building: string;
  campus: string;
  workstations: number | null;
  seats_available: number | null;
  room_type: string;
  is_private: boolean;
  equipment: string[];
  available_until: string;
  isAccessible: boolean;
  hasProjector: boolean;
}

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL ?? 'gemini-1.5-flash';

const formatTime12Hour = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
};

const extractJsonFromText = (text: string) => {
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const rawText = codeBlockMatch ? codeBlockMatch[1] : text;
  const startIndex = rawText.indexOf('{');
  const endIndex = rawText.lastIndexOf('}');
  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
    return null;
  }
  const jsonSlice = rawText.slice(startIndex, endIndex + 1);
  try {
    return JSON.parse(jsonSlice);
  } catch (error) {
    return null;
  }
};

const listGeminiModels = async () => {
  if (!GEMINI_API_KEY) {
    throw new Error('Missing GEMINI_API_KEY');
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1/models?key=${GEMINI_API_KEY}`,
    { method: 'GET' }
  );

  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || `ListModels failed (${response.status}).`;
    throw new Error(message);
  }

  return (data?.models ?? []) as Array<{
    name: string;
    supportedGenerationMethods?: string[];
  }>;
};

const pickFallbackModel = (models: Array<{ name: string; supportedGenerationMethods?: string[] }>) => {
  const supportsGenerate = (model: { supportedGenerationMethods?: string[] }) =>
    (model.supportedGenerationMethods ?? []).includes('generateContent');

  const normalized = models.filter(supportsGenerate);
  const flash = normalized.find((model) => model.name.includes('flash'));
  return flash?.name?.replace('models/', '') ?? normalized[0]?.name?.replace('models/', '') ?? null;
};

const callGemini = async (
  messages: GrokMessage[],
  temperature = 0.2,
  modelOverride?: string
) => {
  if (!GEMINI_API_KEY) {
    throw new Error('Missing GEMINI_API_KEY');
  }

  const modelName = modelOverride ?? GEMINI_MODEL;
  const payload = {
    contents: messages.map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    })),
    generationConfig: { temperature },
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );

  let data: any = null;
  let rawText = '';
  try {
    rawText = await response.text();
    data = rawText ? JSON.parse(rawText) : null;
  } catch (error) {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.error?.message ||
      `Gemini request failed (${response.status}). ${rawText.slice(0, 200)}`;

    if (!modelOverride && message.includes('Call ListModels')) {
      const models = await listGeminiModels();
      const fallbackModel = pickFallbackModel(models);
      if (fallbackModel) {
        return callGemini(messages, temperature, fallbackModel);
      }
    }

    throw new Error(message);
  }

  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
};

const getBusyRoomsForWindow = (date: string, startTime: string, endTime: string, wing?: string) => {
  const dayOfWeek = getDayOfWeek(date);
  const wingPrefix = wing ? wing.charAt(0).toUpperCase() : null;
  const rooms = new Set<string>();

  SCHEDULE_DATA.forEach((session) => {
    if (!session.daysOfWeek.includes(dayOfWeek)) return;
    if (date < session.startDate || date > session.endDate) return;
    if (!timeOverlaps(startTime, endTime, session.timeSlot.start, session.timeSlot.end)) return;
    if (wingPrefix && !session.room.toUpperCase().startsWith(wingPrefix)) return;
    rooms.add(session.room);
  });

  return Array.from(rooms).sort();
};

export async function POST(request: NextRequest) {
  const { supabase, user, error: authError } = await getAuthenticatedClient(request);
  if (!supabase || !user) {
    return NextResponse.json(
      { reply: authError || 'Please sign in to use the assistant.' },
      { status: 401 }
    );
  }

  if (!GEMINI_API_KEY) {
    return NextResponse.json(
      { reply: 'Missing GEMINI_API_KEY. Add it to your environment to enable Gemini.' },
      { status: 500 }
    );
  }

  const body = await request.json();
  const messages = Array.isArray(body?.messages) ? body.messages : [];
  const lastUserMessage = [...messages].reverse().find((msg) => msg.role === 'user')?.content;

  if (!lastUserMessage) {
    return NextResponse.json(
      { reply: 'Share what you need and I can find available spaces.' },
      { status: 400 }
    );
  }

  const today = new Date().toISOString().split('T')[0];
  const parserPrompt = `
You extract booking search intents and output JSON only.
Fields: intent ("find_room" or "other"), date (YYYY-MM-DD or null), startTime (HH:mm or null), endTime (HH:mm or null),
needsWorkstation (boolean), roomType ("Classroom" | "Lab" | "Project Room" | null),
wing (e.g. "D-Wing" or null), hasProjector (boolean), isPrivate (boolean or null).
Assume today is ${today}. If the user says "today", use ${today}. Default wing to "D-Wing" if not mentioned.
If time range is given (e.g., "between 12:30 and 1:30"), map to startTime and endTime in 24h format.
Return JSON only.
  `.trim();

  let parsedQuery: ParsedQuery | null = null;
  let parseContent = '';
  try {
    parseContent = await callGemini(
      [
        { role: 'system', content: parserPrompt },
        { role: 'user', content: lastUserMessage },
      ],
      0
    );
    parsedQuery = extractJsonFromText(parseContent) as ParsedQuery | null;
  } catch (error) {
    console.error('Chat parse error:', error);
    return NextResponse.json(
      {
        reply:
          error instanceof Error
            ? `The assistant had trouble understanding that request. ${error.message}`
            : 'The assistant had trouble understanding that request.',
      },
      { status: 500 }
    );
  }

  if (!parsedQuery) {
    console.error('Chat parse empty response:', parseContent);
    return NextResponse.json(
      {
        reply:
          'The assistant response was unreadable. Please try rephrasing with a date and time range.',
      },
      { status: 500 }
    );
  }

  if (!parsedQuery || parsedQuery.intent !== 'find_room') {
    return NextResponse.json({
      reply: 'I can help find available rooms. Try asking for a time window and date.',
    });
  }

  const missingFields: string[] = [];
  if (!parsedQuery.date) missingFields.push('date');
  if (!parsedQuery.startTime) missingFields.push('startTime');
  if (!parsedQuery.endTime) missingFields.push('endTime');

  if (missingFields.length > 0) {
    return NextResponse.json({
      reply:
        'I can help, but I need a date and a time range (for example: “today between 12:30 and 1:30”).',
      missingFields,
    });
  }

  const wing = parsedQuery.wing || 'D-Wing';
  const roomType = parsedQuery.roomType || (parsedQuery.needsWorkstation ? 'Classroom' : null);

  const searchParams = new URLSearchParams({
    date: parsedQuery.date!,
    startTime: parsedQuery.startTime!,
    endTime: parsedQuery.endTime!,
    wing,
  });

  if (roomType) {
    searchParams.set('roomType', roomType);
  }

  if (parsedQuery.hasProjector) {
    searchParams.set('hasProjector', 'true');
  }

  if (parsedQuery.isPrivate !== null) {
    searchParams.set('isPrivate', String(parsedQuery.isPrivate));
  }

  const authHeader = request.headers.get('authorization') || '';
  const searchUrl = new URL(`/api/search?${searchParams.toString()}`, request.url);

  const searchResponse = await fetch(searchUrl.toString(), {
    headers: { Authorization: authHeader },
  });

  const searchData = await searchResponse.json();
  if (!searchResponse.ok || !searchData?.success) {
    return NextResponse.json(
      { reply: searchData?.message || 'Search failed. Please try again.' },
      { status: 500 }
    );
  }

  let rooms: AvailableRoom[] = searchData?.data?.rooms ?? [];
  if (parsedQuery.needsWorkstation) {
    rooms = rooms.filter((room) => (room.workstations ?? 0) > 0);
  }

  rooms.sort((a, b) => (b.workstations ?? 0) - (a.workstations ?? 0));
  const suggestions = rooms.slice(0, 3).map((room) => ({
    roomNumber: room.room_number,
    roomType: room.room_type,
    workstations: room.workstations,
    date: parsedQuery!.date!,
    startTime: parsedQuery!.startTime!,
    endTime: parsedQuery!.endTime!,
    wing: room.wing,
    bookUrl: `/book?room=${encodeURIComponent(room.room_number)}&date=${encodeURIComponent(
      parsedQuery!.date!
    )}&startTime=${encodeURIComponent(parsedQuery!.startTime!)}&endTime=${encodeURIComponent(
      parsedQuery!.endTime!
    )}`,
    mapUrl: `/search?date=${encodeURIComponent(parsedQuery!.date!)}&startTime=${encodeURIComponent(
      parsedQuery!.startTime!
    )}&endTime=${encodeURIComponent(parsedQuery!.endTime!)}&wing=${encodeURIComponent(
      room.wing || wing
    )}&mapRoomId=${encodeURIComponent(room.room_number)}`,
  }));

  const busyRooms = getBusyRoomsForWindow(
    parsedQuery.date!,
    parsedQuery.startTime!,
    parsedQuery.endTime!,
    wing
  );

  const timeRangeLabel = `${formatTime12Hour(parsedQuery.startTime!)} - ${formatTime12Hour(
    parsedQuery.endTime!
  )}`;

  if (suggestions.length === 0) {
    const busyNote =
      busyRooms.length > 0
        ? `Rooms with classes during that window include ${busyRooms.slice(0, 6).join(', ')}.`
        : 'No overlapping classes were found, so it may be fully booked.';

    return NextResponse.json({
      reply: `I couldn’t find any available rooms ${roomType ? `in ${roomType.toLowerCase()}s ` : ''}between ${timeRangeLabel} on ${parsedQuery.date}. ${busyNote} Want to try a different time?`,
      suggestions: [],
    });
  }

  const busySnippet =
    busyRooms.length > 0
      ? `Rooms with classes during that window include ${busyRooms.slice(0, 6).join(', ')}.`
      : '';

  return NextResponse.json({
    reply: `Here are a few available options between ${timeRangeLabel} on ${parsedQuery.date} in ${wing}. ${busySnippet} Use the buttons to book or view the room on the map.`,
    suggestions,
  });
}
