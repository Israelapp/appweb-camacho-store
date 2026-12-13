'use client';

import { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, SendHorizontal, X } from 'lucide-react';
import { api, mensajeDeError } from '../lib/api';
import { cn } from '../lib/cn';

interface Mensaje { autor: 'usuario' | 'bot'; texto: string }

const SUGERENCIAS = ['¿Cuánto cuesta un botellón?', '¿Qué métodos de pago aceptan?', '¿Cómo hago una reserva?'];

export default function PublicAssistant() {
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([
    { autor: 'bot', texto: '¡Hola! Soy el asistente de Camacho Store. ¿En qué te ayudo con tus recargas, precios o pagos?' },
  ]);
  const [texto, setTexto] = useState('');
  const [pensando, setPensando] = useState(false);
  const finRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensajes, pensando]);

  async function enviar(contenido: string) {
    const limpio = contenido.trim();
    if (!limpio || pensando) return;
    setTexto('');
    setMensajes((m) => [...m, { autor: 'usuario', texto: limpio }]);
    setPensando(true);
    try {
      const data = await api<{ reply?: string }>('/assistant/chat', { method: 'POST', json: { message: limpio } });
      setMensajes((m) => [...m, { autor: 'bot', texto: data.reply || 'Lo siento, no pude procesar tu consulta.' }]);
    } catch (error) {
      setMensajes((m) => [...m, { autor: 'bot', texto: mensajeDeError(error) }]);
    } finally {
      setPensando(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      {abierto ? (
        <section aria-label="Asistente virtual"
                 className="flex h-[min(34rem,calc(100dvh-2rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-pop ring-1 ring-slate-200 animate-entrada sm:w-96">
          <header className="flex items-center gap-3 bg-gradient-to-r from-brand-700 to-brand-500 px-4 py-3.5 text-white">
            <span className="grid size-9 place-items-center rounded-full bg-white/15"><Bot className="size-5" /></span>
            <div className="flex-1">
              <h3 className="text-sm font-semibold">Asistente Camacho</h3>
              <p className="flex items-center gap-1.5 text-xs text-brand-100"><span className="size-1.5 rounded-full bg-emerald-400" /> En línea</p>
            </div>
            <button onClick={() => setAbierto(false)} aria-label="Cerrar asistente" className="rounded-lg p-1.5 hover:bg-white/10"><X className="size-5" /></button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4" aria-live="polite">
            {mensajes.map((m, i) => (
              <div key={i} className={cn('flex', m.autor === 'usuario' ? 'justify-end' : 'justify-start')}>
                <p className={cn('max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm',
                  m.autor === 'usuario' ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-white text-slate-800 shadow-card ring-1 ring-slate-100')}>
                  {m.texto}
                </p>
              </div>
            ))}
            {pensando && (
              <div className="flex w-fit gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-card" aria-label="Escribiendo">
                {[0, 150, 300].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d}ms` }} />)}
              </div>
            )}
            {mensajes.length === 1 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGERENCIAS.map((s) => (
                  <button key={s} onClick={() => enviar(s)} className="rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-medium text-brand hover:bg-brand-50">
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={finRef} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); void enviar(texto); }} className="flex items-center gap-2 border-t border-slate-100 p-3">
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe tu pregunta…" maxLength={1000} aria-label="Mensaje"
                   className="h-11 flex-1 rounded-full bg-slate-100 px-4 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200" />
            <button type="submit" disabled={!texto.trim() || pensando} aria-label="Enviar"
                    className="grid size-11 place-items-center rounded-full bg-brand text-white transition hover:bg-brand-dark disabled:opacity-40">
              <SendHorizontal className="size-4" />
            </button>
          </form>
        </section>
      ) : (
        <button onClick={() => setAbierto(true)} aria-label="Abrir asistente virtual"
                className="flex items-center gap-2 rounded-full bg-brand p-4 font-semibold text-white shadow-pop transition hover:-translate-y-0.5 hover:bg-brand-dark sm:py-3.5 sm:pl-4 sm:pr-5">
          <MessageCircle className="size-6 sm:size-5" /> <span className="hidden text-sm sm:inline">¿Dudas? Pregúntame</span>
        </button>
      )}
    </div>
  );
}
