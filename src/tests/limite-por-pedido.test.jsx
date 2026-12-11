import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CartProvider, useCart } from '../context/CartContext';
import { TiendaProvider, useTienda } from '../context/TiendaContext';
import ItemCarrito from '../components/molecules/ItemCarrito';
import ModalCarrito from '../components/organisms/ModalCarrito';
import { CART_KEY, PRODUCTOS_KEY, PRODUCTOS_DEFAULT } from '../services/storage';
import { MAX_POR_PRODUCTO, lineaSobreLimite } from '../utils/stock';

// "La Cosecha de Papita" (SAN002) no tiene receta: se usa con 100 unidades en vitrina,
// así el stock alcanzaría para más que el máximo por pedido.
const sandwich = { ...PRODUCTOS_DEFAULT.find((p) => p.codigo === 'SAN002'), stock: 100 };
const linea = (cantidad) => ({ id: 'SAN002', codigo: 'SAN002', factor: 1, nombre: sandwich.nombre, precio: 1800, imagen: 'menu/Sandwich1', variante: 'entera', cantidad });

let tienda;
let carrito;
function Espia() {
  tienda = useTienda();
  carrito = useCart();
  return null;
}

const montar = (lineas, { conModal = false } = {}) => {
  localStorage.setItem(PRODUCTOS_KEY, JSON.stringify(PRODUCTOS_DEFAULT.map((p) => (p.codigo === 'SAN002' ? sandwich : p))));
  localStorage.setItem(CART_KEY, JSON.stringify(lineas));
  return render(
    <MemoryRouter>
      <CartProvider>
        <TiendaProvider>
          <Espia />
          {conModal ? <ModalCarrito /> : lineas.map((l) => <ItemCarrito key={l.id + l.variante} item={l} />)}
        </TiendaProvider>
      </CartProvider>
    </MemoryRouter>
  );
};

describe('Máximo de unidades por producto en un pedido', () => {
  it('es el mismo límite que valida orden-service (50)', () => {
    expect(MAX_POR_PRODUCTO).toBe(50);
  });

  it('con stock de sobra, el máximo del carrito es 50 y no el stock', () => {
    montar([]);
    expect(tienda.maximoPara('SAN002', 1)).toBe(50);
  });

  it('descuenta lo que ya está en el carrito de esa misma línea', () => {
    montar([linea(30)]);
    expect(tienda.maximoPara('SAN002', 1)).toBe(20);
    // sin contar la propia línea (como lo usa ItemCarrito), vuelve a ser 50
    expect(tienda.maximoPara('SAN002', 1, linea(30))).toBe(50);
  });

  it('si el stock es menor que 50, manda el stock', () => {
    localStorage.setItem(PRODUCTOS_KEY, JSON.stringify(PRODUCTOS_DEFAULT));
    localStorage.setItem(CART_KEY, '[]');
    render(<CartProvider><TiendaProvider><Espia /></TiendaProvider></CartProvider>);
    expect(tienda.maximoPara('SAN002', 1)).toBe(2);
  });

  it('agregarConStock no deja pasar de 50 aunque se pidan 70', () => {
    montar([]);
    let agregadas;
    act(() => { agregadas = tienda.agregarConStock(sandwich, 'entera', 70); });
    expect(agregadas).toBe(50);
    expect(carrito.carrito[0].cantidad).toBe(50);
  });

  it('en el carrito, el botón + se deshabilita en 50 y se explica el motivo', () => {
    montar([linea(50)]);
    expect(screen.getByRole('button', { name: 'Aumentar cantidad' })).toBeDisabled();
    expect(screen.getByText('Máximo 50 por pedido')).toBeInTheDocument();
    expect(screen.queryByText(/Solo quedan/)).not.toBeInTheDocument();
  });

  it('un carrito antiguo con 70 avisa que hay que bajar la cantidad', () => {
    montar([linea(70)]);
    expect(screen.getByText('Máximo 50 por pedido: baja la cantidad')).toBeInTheDocument();
  });

  it('"Ir a pagar" no avanza con más de 50 y lo avisa en el carrito', () => {
    montar([linea(70)], { conModal: true });
    act(() => { carrito.setMostrarModalCarrito(true); });
    fireEvent.click(screen.getByRole('button', { name: /Ir a pagar/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('Puedes pedir hasta 50 unidades de La Cosecha de Papita por pedido');
  });

  it('lineaSobreLimite encuentra la línea que pasa el máximo', () => {
    expect(lineaSobreLimite([linea(10), { ...linea(51), id: 'X' }]).id).toBe('X');
    expect(lineaSobreLimite([linea(50)])).toBeNull();
    expect(lineaSobreLimite(undefined)).toBeNull();
  });
});
