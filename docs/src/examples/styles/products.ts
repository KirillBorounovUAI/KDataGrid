/**
 * Productos de ejemplo para las guías de estilos y para «Probar la grilla».
 * Las descripciones tienen largos distintos, para ver cómo se parte el texto.
 */
export interface Product {
  code: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
}

export const products: Product[] = [
  { code: 'P-101', name: 'Taladro percutor 650 W', category: 'Herramientas', price: 89.9, stock: 14, description: 'Mandril de 13 mm, velocidad variable y función de percusión para hormigón y mampostería.' },
  { code: 'P-102', name: 'Juego de destornilladores', category: 'Herramientas', price: 24.5, stock: 0, description: 'Doce piezas con puntas imantadas.' },
  { code: 'P-103', name: 'Lámpara de escritorio LED', category: 'Iluminación', price: 32, stock: 57, description: 'Brazo flexible, tres temperaturas de color y regulación táctil de la intensidad.' },
  { code: 'P-104', name: 'Silla ergonómica', category: 'Oficina', price: 249, stock: 6, description: 'Respaldo de malla con apoyo lumbar regulable, apoyabrazos ajustables en altura y base de aluminio con ruedas para pisos duros.' },
  { code: 'P-105', name: 'Cinta métrica 5 m', category: 'Herramientas', price: 9.75, stock: 120, description: 'Cinta de acero con freno.' },
  { code: 'P-106', name: 'Monitor 27 pulgadas', category: 'Electrónica', price: 319, stock: 11, description: 'Panel IPS de 2560 × 1440, 75 Hz, con soporte regulable en altura y conexión USB-C con carga de 65 W.' },
  { code: 'P-107', name: 'Teclado mecánico', category: 'Electrónica', price: 79, stock: 23, description: 'Distribución en español, interruptores táctiles y retroiluminación blanca.' },
  { code: 'P-108', name: 'Organizador de cables', category: 'Oficina', price: 12.4, stock: 88, description: 'Canaleta adhesiva de un metro.' },
  { code: 'P-109', name: 'Guirnalda de luces cálidas', category: 'Iluminación', price: 18.9, stock: 34, description: 'Diez metros con cien luces LED, apta para exteriores, con temporizador de seis horas.' },
  { code: 'P-110', name: 'Escalera plegable de aluminio', category: 'Hogar', price: 104, stock: 3, description: 'Cinco escalones antideslizantes, traba de seguridad y capacidad de 150 kg. Plegada mide 12 cm de espesor.' },
  { code: 'P-111', name: 'Caja de herramientas', category: 'Herramientas', price: 45, stock: 19, description: 'Bandeja extraíble y cierres metálicos.' },
  { code: 'P-112', name: 'Auriculares inalámbricos', category: 'Electrónica', price: 129, stock: 0, description: 'Cancelación activa de ruido, treinta horas de batería y carga rápida por USB-C.' },
  { code: 'P-113', name: 'Pizarra blanca 90 × 60', category: 'Oficina', price: 38.5, stock: 9, description: 'Superficie magnética con marco de aluminio y bandeja para marcadores.' },
  { code: 'P-114', name: 'Reflector solar exterior', category: 'Iluminación', price: 27.8, stock: 41, description: 'Sensor de movimiento y panel orientable.' },
  { code: 'P-115', name: 'Set de llaves combinadas', category: 'Herramientas', price: 56, stock: 15, description: 'Catorce llaves de 8 a 24 mm en acero cromo vanadio, con estuche enrollable.' },
  { code: 'P-116', name: 'Purificador de aire', category: 'Hogar', price: 189, stock: 7, description: 'Filtro HEPA para ambientes de hasta 40 m², modo nocturno silencioso e indicador de cambio de filtro.' },
];
