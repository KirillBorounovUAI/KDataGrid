/**
 * Productos de ejemplo. Un arreglo ya es un dataset válido: la grilla lee cada
 * fila por su índice (`products[i]`) y nunca modifica el arreglo.
 */
export interface Product {
  code: string;
  name: string;
  category: string;
  price: number;
  stock: number;
}

export const products: Product[] = [
  { code: 'P-101', name: 'Taladro percutor 650 W', category: 'Herramientas', price: 89.9, stock: 14 },
  { code: 'P-102', name: 'Juego de destornilladores', category: 'Herramientas', price: 24.5, stock: 0 },
  { code: 'P-103', name: 'Lámpara de escritorio LED', category: 'Iluminación', price: 32, stock: 57 },
  { code: 'P-104', name: 'Silla ergonómica', category: 'Oficina', price: 249, stock: 6 },
  { code: 'P-105', name: 'Cinta métrica 5 m', category: 'Herramientas', price: 9.75, stock: 120 },
  { code: 'P-106', name: 'Monitor 27 pulgadas', category: 'Electrónica', price: 319, stock: 11 },
  { code: 'P-107', name: 'Teclado mecánico', category: 'Electrónica', price: 79, stock: 23 },
  { code: 'P-108', name: 'Organizador de cables', category: 'Oficina', price: 12.4, stock: 88 },
  { code: 'P-109', name: 'Guirnalda de luces cálidas', category: 'Iluminación', price: 18.9, stock: 34 },
  { code: 'P-110', name: 'Escalera plegable de aluminio', category: 'Hogar', price: 104, stock: 3 },
  { code: 'P-111', name: 'Caja de herramientas', category: 'Herramientas', price: 45, stock: 19 },
  { code: 'P-112', name: 'Auriculares inalámbricos', category: 'Electrónica', price: 129, stock: 0 },
  { code: 'P-113', name: 'Pizarra blanca 90 × 60', category: 'Oficina', price: 38.5, stock: 9 },
  { code: 'P-114', name: 'Reflector solar exterior', category: 'Iluminación', price: 27.8, stock: 41 },
  { code: 'P-115', name: 'Set de llaves combinadas', category: 'Herramientas', price: 56, stock: 15 },
  { code: 'P-116', name: 'Purificador de aire', category: 'Hogar', price: 189, stock: 7 },
];
