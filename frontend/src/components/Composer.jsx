import React, { useLayoutEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';

export default function Composer({ value, onChange, onSend, busy, disabled, placeholder, autoFocus }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const submit = (e) => {
    e.preventDefault();
    if (value.trim() && !busy && !disabled) onSend(value.trim());
  };

  return (
    <form className="composer" onSubmit={submit}>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-label="Your question"
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
        }}
      />
      <button type="submit" className="send" disabled={!value.trim() || busy || disabled} aria-label="Ask">
        <ArrowRight size={20} aria-hidden="true" />
      </button>
    </form>
  );
}
