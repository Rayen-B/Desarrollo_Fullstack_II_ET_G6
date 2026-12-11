import React, { useEffect, useState } from 'react';

// Cantidad que se puede escribir directamente (para pedir 30 sin presionar + treinta veces).
// Mientras se escribe solo acepta dígitos; al salir del campo o presionar Enter se ajusta entre 1 y el máximo
// (el menor entre el stock y el máximo por pedido) y recién ahí se avisa el cambio con onCambio.
export default function CampoCantidad({ valor, maximo, onCambio, etiqueta = 'Cantidad', id, className = '' }) {
  const [texto, setTexto] = useState(String(valor));

  // Si la cantidad cambia desde afuera (botones − / +), el campo la muestra
  useEffect(() => setTexto(String(valor)), [valor]);

  const confirmar = () => {
    const escrito = parseInt(texto, 10);
    const tope = Math.max(1, maximo);
    const ajustado = Number.isNaN(escrito) ? valor : Math.min(Math.max(1, escrito), tope);
    setTexto(String(ajustado));
    if (ajustado !== valor) onCambio(ajustado);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      id={id}
      className={`campo-cantidad ${className}`.trim()}
      aria-label={etiqueta}
      value={texto}
      maxLength={3}
      onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))}
      onBlur={confirmar}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          confirmar();
        }
      }}
    />
  );
}
