import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderizar, escribir, clic, porId } from './utils';
import { Rutas } from '../App';
import { CART_KEY } from '../services/storage';
import { regionesYComunas, comunasDe, ubicacionDe } from '../utils/regiones';

const METROPOLITANA = 'Región Metropolitana de Santiago';
const opciones = (select) => [...select.options].map((o) => o.value).filter(Boolean);

// Nombres que guardaba el registro antes de usar la lista única
const NOMBRES_ANTIGUOS = ['Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo', 'Valparaíso', METROPOLITANA, "O'Higgins",
  'Maule', 'Ñuble', 'Biobío', 'La Araucanía', 'Los Ríos', 'Los Lagos', 'Aysén', 'Magallanes y de la Antártica Chilena'];

describe('Regiones y comunas de Chile', () => {
  it('están las 16 regiones y las 346 comunas, sin repetir', () => {
    const todas = regionesYComunas.flatMap((r) => r.comunas);
    expect(regionesYComunas).toHaveLength(16);
    expect(todas).toHaveLength(346);
    expect(new Set(todas).size).toBe(346);
    expect(comunasDe(METROPOLITANA)).toHaveLength(52);
  });

  it('el registro ofrece todas las comunas de cada región', () => {
    const c = renderizar(<Rutas />, { ruta: '/registro' });
    expect(opciones(porId(c, 'regRegion'))).toEqual(regionesYComunas.map((r) => r.region));
    regionesYComunas.forEach(({ region, comunas }) => {
      escribir(porId(c, 'regRegion'), region);
      expect(opciones(porId(c, 'regComuna'))).toEqual(comunas);
    });
  });

  it('reconoce los nombres cortos que guardaba antes el registro', () => {
    const regiones = NOMBRES_ANTIGUOS.map((region) => ubicacionDe({ region }).region);
    expect(regiones).not.toContain('');
    expect(new Set(regiones).size).toBe(16);
    expect(ubicacionDe({ region: 'Magallanes y de la Antártica Chilena', comuna: 'Puerto Natales' }).comuna).toBe('Natales');
  });

  it('sin región, o con una comuna que no es de la región, queda vacío para elegir', () => {
    expect(ubicacionDe(null)).toEqual({ region: '', comuna: '' });
    expect(ubicacionDe({ region: 'Otra', comuna: 'Santiago' })).toEqual({ region: '', comuna: '' });
    expect(ubicacionDe({ region: METROPOLITANA, comuna: 'Arica' })).toEqual({ region: METROPOLITANA, comuna: '' });
  });

  it('el pago muestra la región y comuna de una cuenta antigua', () => {
    localStorage.setItem('tienda_usuario_sesion', JSON.stringify({ run: '201239877', nombre: 'Ana', apellidos: 'Pérez', correo: 'ana@correo.cl', rol: 'Cliente', region: 'Valparaíso', comuna: 'Viña del Mar', direccion: 'Calle 1' }));
    localStorage.setItem(CART_KEY, JSON.stringify([{ id: 'SAN002', codigo: 'SAN002', factor: 1, nombre: 'La Cosecha de Papita', precio: 1800, imagen: 'menu/Sandwich1', variante: 'entera', cantidad: 1 }]));
    const c = renderizar(<Rutas />, { ruta: '/checkout' });
    clic(c.querySelector('input[name="metodoEntrega"][value="despacho"]'));
    expect(porId(c, 'coRegion').value).toBe('Región de Valparaíso');
    expect(porId(c, 'coComuna').value).toBe('Viña del Mar');
  });
});
