'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChatCircleDots, PaperPlaneRight, X } from 'phosphor-react';
import { fetchWithAuth } from '@/lib/api';
import { supabase } from '@/lib/supabase';

type ChatRole = 'user' | 'assistant';

interface ChatSuggestion {
  roomNumber: string;
  roomType?: string;
  workstations?: number | null;
  date: string;
  startTime: string;
  endTime: string;
  wing?: string;
  bookUrl: string;
  mapUrl: string;
}

interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  suggestions?: ChatSuggestion[];
}

interface ChatResponse {
  reply: string;
  suggestions?: ChatSuggestion[];
  missingFields?: string[];
}

const formatTimeRange = (start: string, end: string) => {
  const to12 = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const hours12 = hours % 12 || 12;
    return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
  };

  return `${to12(start)} - ${to12(end)}`;
};

export default function ChatbotWidget() {
  const createMessageId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `msg-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! Tell me what you need, like “Find a workstation between 12:30 and 1:30 today.”',
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const storageKey = 'spacebook-chatbot-state';
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const dragMovedRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLButtonElement>(null);
  const positionRef = useRef<{ x: number | null; y: number | null }>({ x: null, y: null });
  const closedPositionRef = useRef<{ x: number; y: number } | null>(null);
  const anchorRef = useRef<{ right: number; bottom: number } | null>(null);
  const bubbleSize = 56;
  const [isMobile, setIsMobile] = useState(false);
  const [position, setPosition] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });

  const openRoomMap = (roomId: string) => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('spacebook:open-room-map', { detail: { roomId } })
    );
  };

  const ensureSession = async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.warn('Failed to read session before chat request:', error);
    }
    if (data.session) {
      return data.session;
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
    const { data: retryData, error: retryError } = await supabase.auth.getSession();
    if (retryError) {
      console.warn('Failed to read session after retry:', retryError);
    }
    return retryData.session ?? null;
  };

  const lastUserMessage = useMemo(
    () => messages.filter((message) => message.role === 'user').slice(-1)[0],
    [messages]
  );

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isOpen, isLoading]);

  const clampPositionWithSize = (
    nextX: number,
    nextY: number,
    width: number,
    height: number
  ) => {
    const padding = 8;
    const maxX = Math.max(padding, window.innerWidth - width - padding);
    const maxY = Math.max(padding, window.innerHeight - height - padding);
    return {
      x: Math.min(Math.max(padding, nextX), maxX),
      y: Math.min(Math.max(padding, nextY), maxY),
    };
  };

  const clampPosition = (nextX: number, nextY: number) => {
    const widget = widgetRef.current;
    const width = widget?.offsetWidth ?? 56;
    const height = widget?.offsetHeight ?? 56;
    return clampPositionWithSize(nextX, nextY, width, height);
  };

  const setPositionSafe = (next: { x: number; y: number }) => {
    positionRef.current = next;
    setPosition(next);
  };

  const resetPosition = () => {
    positionRef.current = { x: null, y: null };
    setPosition({ x: null, y: null });
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as {
        isOpen?: boolean;
        messages?: ChatMessage[];
        position?: { x: number; y: number } | null;
      };
      if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
        setMessages(parsed.messages);
      }
      if (typeof parsed.isOpen === 'boolean') {
        setIsOpen(parsed.isOpen);
      }
      resetPosition();
      closedPositionRef.current = null;
    } catch (error) {
      // Ignore invalid stored state
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const payload = JSON.stringify({ isOpen, messages });
    window.sessionStorage.setItem(storageKey, payload);
  }, [isOpen, messages]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePointerMove = (event: PointerEvent) => {
      if (!draggingRef.current) return;
      if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) {
        return;
      }
      const nextX = event.clientX - dragOffsetRef.current.x;
      const nextY = event.clientY - dragOffsetRef.current.y;
      const currentPos = positionRef.current;
      const movedX = Math.abs(nextX - (currentPos.x ?? nextX));
      const movedY = Math.abs(nextY - (currentPos.y ?? nextY));
      if (movedX > 4 || movedY > 4) {
        dragMovedRef.current = true;
      }
      const clamped = clampPosition(nextX, nextY);
      setPositionSafe(clamped);
    };

    const handlePointerUp = () => {
      draggingRef.current = false;
      activePointerIdRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('blur', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('blur', handlePointerUp);
    };
  }, []);

  const handleDragStart = (event: React.PointerEvent) => {
    const target = event.target as HTMLElement | null;
    if (target && target.closest('button, a, input, textarea, select')) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    draggingRef.current = true;
    dragMovedRef.current = false;
    activePointerIdRef.current = event.pointerId;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    dragOffsetRef.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const widget = widgetRef.current;
    if (!widget) return;

    if (isOpen && positionRef.current.x !== null && positionRef.current.y !== null) {
      closedPositionRef.current = {
        x: positionRef.current.x,
        y: positionRef.current.y,
      };
    }

    const ensureClamped = () => {
      const rect = widget.getBoundingClientRect();
      const current = positionRef.current;
      if (current.x === null || current.y === null) return;
      const clamped = clampPositionWithSize(current.x, current.y, rect.width, rect.height);
      setPositionSafe(clamped);
    };

    const raf = window.requestAnimationFrame(ensureClamped);
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const widget = widgetRef.current;
    const anchor = anchorRef.current;
    if (!widget || !anchor) return;

    const alignToAnchor = () => {
      const rect = widget.getBoundingClientRect();
      const nextX = anchor.right - rect.width;
      const nextY = anchor.bottom - rect.height;
      const clamped = clampPositionWithSize(nextX, nextY, rect.width, rect.height);
      setPositionSafe(clamped);
    };

    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(alignToAnchor);
    });

    const observer = new ResizeObserver(alignToAnchor);
    observer.observe(widget);

    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [isOpen]);

  const handleDragEnd = () => {
    draggingRef.current = false;
    activePointerIdRef.current = null;
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      if (position.x === null || position.y === null) return;
      const clamped = clampPosition(position.x, position.y);
      setPositionSafe(clamped);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [position.x, position.y]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isOpen || !closedPositionRef.current) return;
    const widget = widgetRef.current;
    if (!widget) return;
    const rect = widget.getBoundingClientRect();
    const clamped = clampPositionWithSize(
      closedPositionRef.current.x,
      closedPositionRef.current.y,
      rect.width,
      rect.height
    );
    setPositionSafe(clamped);
  }, [isOpen]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    setError(null);
    setInput('');

    setIsAuthLoading(true);
    const session = await ensureSession();
    setIsAuthLoading(false);
    if (!session) {
      setError('Please sign in to use the assistant.');
      return;
    }

    const userMessage: ChatMessage = {
      id: createMessageId(),
      role: 'user',
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const requestBody = JSON.stringify({
        messages: [...messages, userMessage].map(({ role, content }) => ({
          role,
          content,
        })),
      });

      let response: Response | null = null;
      try {
        response = await fetchWithAuth('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
        });
      } catch (err) {
        if (err instanceof Error && err.message.includes('Not authenticated')) {
          setIsAuthLoading(true);
          const refreshedSession = await ensureSession();
          setIsAuthLoading(false);
          if (!refreshedSession) {
            throw new Error('Please sign in to use the assistant.');
          }
          response = await fetchWithAuth('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: requestBody,
          });
        } else {
          throw err;
        }
      }

      const data: ChatResponse = await response!.json();
      if (!response.ok) {
        throw new Error(data.reply || 'Unable to reach the assistant right now.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: 'assistant',
          content: data.reply,
          suggestions: data.suggestions,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      ref={widgetRef}
      className={`fixed z-50 ${
        position.x !== null && position.y !== null
          ? ''
          : isMobile
            ? 'right-2 bottom-[5.5rem]'
            : 'right-6 bottom-6'
      }`}
      style={position.x !== null && position.y !== null ? { left: position.x, top: position.y } : undefined}
    >
      {!isOpen && (
        <button
          type="button"
          ref={bubbleRef}
          onPointerDown={handleDragStart}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          onLostPointerCapture={handleDragEnd}
          onClick={() => {
            if (dragMovedRef.current) return;
            if (closedPositionRef.current) {
              setPositionSafe(closedPositionRef.current);
            }
            if (bubbleRef.current) {
              const rect = bubbleRef.current.getBoundingClientRect();
              anchorRef.current = { right: rect.right, bottom: rect.bottom };
            }
            setIsOpen(true);
          }}
          className="flex items-center justify-center w-14 h-14 rounded-full shadow-lg bg-[var(--color-primary)] text-white touch-none"
          aria-label="Open assistant"
        >
          <ChatCircleDots size={28} weight="fill" />
        </button>
      )}

      {isOpen && (
        <div
          className="w-[320px] sm:w-[360px] rounded-2xl shadow-xl border border-[var(--color-border)] flex flex-col overflow-hidden bg-[var(--color-surface)]"
        >
          <div
            className="flex items-center justify-between px-4 py-3 cursor-move bg-[var(--color-primary-dark)] text-white touch-none"
            onPointerDown={handleDragStart}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            onLostPointerCapture={handleDragEnd}
          >
            <div className="font-semibold">Spacebook Assistant</div>
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => {
                const widget = widgetRef.current;
                if (widget) {
                  const rect = widget.getBoundingClientRect();
                  const nextX = rect.right - bubbleSize;
                  const nextY = rect.bottom - bubbleSize;
                  const clamped = clampPositionWithSize(nextX, nextY, bubbleSize, bubbleSize);
                  closedPositionRef.current = { x: clamped.x, y: clamped.y };
                  setPositionSafe(clamped);
                }
                setIsOpen(false);
              }}
              aria-label="Close assistant"
              className="hover:opacity-80"
            >
              <X size={18} />
            </button>
          </div>

          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-[var(--color-bg-muted)] max-h-[420px]"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`rounded-2xl px-3 py-2 text-sm shadow-sm max-w-[85%] ${
                    message.role === 'user'
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)]'
                  }`}
                >
                  <p className="whitespace-pre-line">{message.content}</p>
                  {message.suggestions && message.suggestions.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {message.suggestions.map((suggestion) => (
                        <div
                          key={`${suggestion.roomNumber}-${suggestion.startTime}-${suggestion.endTime}`}
                          className="rounded-xl border border-[var(--color-border)] p-3"
                        >
                          <div className="font-semibold">
                            {suggestion.roomNumber}
                            {suggestion.roomType ? ` • ${suggestion.roomType}` : ''}
                          </div>
                          <div className="text-xs text-[var(--color-text-muted)]">
                            {suggestion.wing ? `${suggestion.wing} • ` : ''}
                            {suggestion.date} • {formatTimeRange(suggestion.startTime, suggestion.endTime)}
                          </div>
                          {typeof suggestion.workstations === 'number' && (
                            <div className="text-xs mt-1 text-[var(--color-text-muted)]">
                              {suggestion.workstations} workstations
                            </div>
                          )}
                          <div className="flex gap-2 mt-3">
                            <a
                              href={suggestion.bookUrl}
                              className="flex-1 text-center text-xs font-semibold py-2 rounded-lg bg-[var(--color-primary)] text-white"
                            >
                              Book
                            </a>
                            <button
                              type="button"
                              onClick={() => openRoomMap(suggestion.roomNumber)}
                              className="flex-1 text-center text-xs font-semibold py-2 rounded-lg border border-[var(--color-border)] text-[var(--color-text)] bg-[var(--color-bg)]"
                            >
                              See on Map
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isAuthLoading && (
              <div className="text-xs text-[var(--color-text-muted)]">Reconnecting...</div>
            )}
            {isLoading && (
              <div className="text-xs text-[var(--color-text-muted)]">
                Searching for availability…
              </div>
            )}
          </div>

          <div className="border-t border-[var(--color-border)] px-3 py-2">
            {error && (
              <div className="text-xs mb-2 text-[var(--color-error)]">
                {error}
              </div>
            )}
            <div className="flex items-center gap-2">
              <textarea
                rows={2}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                className="flex-1 rounded-xl px-3 py-2 text-sm border border-[var(--color-border)]"
                placeholder="Ask about rooms or workstations..."
              />
              <button
                type="button"
                onClick={sendMessage}
                disabled={isLoading || !input.trim()}
                className={`rounded-full w-10 h-10 flex items-center justify-center text-white ${
                  input.trim() ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
                }`}
                aria-label="Send message"
              >
                <PaperPlaneRight size={18} weight="fill" />
              </button>
            </div>
            {lastUserMessage && isLoading && (
              <div className="text-xs mt-2 text-[var(--color-text-muted)]">
                Searching availability for: “{lastUserMessage.content.slice(0, 80)}”
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
