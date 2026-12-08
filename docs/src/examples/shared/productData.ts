import { createSeededRandom, pick, intBetween, floatBetween, chance, randomAlnum } from './random';

export interface ProductRecord {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  rating: number;
  sku: string;
  /** ISO `YYYY-MM-DD`. */
  releaseDate: string;
  inStock: boolean;
  description: string;
}

const CATEGORIES = [
  'Electrónica',
  'Hogar y Cocina',
  'Deportes y Aire Libre',
  'Ropa',
  'Calzado',
  'Juguetes',
  'Libros',
  'Belleza y Cuidado Personal',
  'Herramientas',
  'Jardín',
  'Mascotas',
  'Automotor',
  'Oficina',
  'Música e Instrumentos',
  'Alimentos y Bebidas',
] as const;

const CATEGORY_PREFIX: Record<(typeof CATEGORIES)[number], string> = {
  Electrónica: 'ELC',
  'Hogar y Cocina': 'HOG',
  'Deportes y Aire Libre': 'DEP',
  Ropa: 'ROP',
  Calzado: 'CAL',
  Juguetes: 'JUG',
  Libros: 'LIB',
  'Belleza y Cuidado Personal': 'BEL',
  Herramientas: 'HER',
  Jardín: 'JAR',
  Mascotas: 'MAS',
  Automotor: 'AUT',
  Oficina: 'OFI',
  'Música e Instrumentos': 'MUS',
  'Alimentos y Bebidas': 'ALI',
};

const CATEGORY_PRODUCT_TYPES: Record<(typeof CATEGORIES)[number], string[]> = {
  Electrónica: [
    'Auricular Bluetooth',
    'Parlante Portátil',
    'Cámara de Acción',
    'Teclado Mecánico',
    'Mouse Inalámbrico',
    'Monitor 27"',
    'Cargador Rápido',
    'Power Bank',
    'Router Wi-Fi',
    'Smartwatch',
  ],
  'Hogar y Cocina': [
    'Batidora',
    'Cafetera',
    'Sartén Antiadherente',
    'Set de Cuchillos',
    'Aspiradora',
    'Licuadora',
    'Horno Tostador',
    'Olla a Presión',
    'Purificador de Aire',
    'Termo',
  ],
  'Deportes y Aire Libre': [
    'Bicicleta de Montaña',
    'Carpa para Camping',
    'Mochila de Trekking',
    'Pelota de Fútbol',
    'Set de Mancuernas',
    'Colchoneta de Yoga',
    'Linterna LED',
    'Cantimplora',
    'Bastones de Trekking',
    'Guantes de Ciclismo',
  ],
  Ropa: [
    'Campera Impermeable',
    'Remera de Algodón',
    'Pantalón Cargo',
    'Buzo con Capucha',
    'Camisa Formal',
    'Short Deportivo',
    'Chaleco Acolchado',
    'Vestido Casual',
    'Sweater de Lana',
    'Bufanda',
  ],
  Calzado: [
    'Zapatilla Running',
    'Bota de Trekking',
    'Sandalia',
    'Zapato de Vestir',
    'Zapatilla Urbana',
    'Ojota',
    'Bota de Lluvia',
    'Mocasín',
    'Zapatilla de Entrenamiento',
    'Pantufla',
  ],
  Juguetes: [
    'Set de Bloques de Construcción',
    'Muñeco de Acción',
    'Rompecabezas 1000 piezas',
    'Auto a Control Remoto',
    'Peluche',
    'Juego de Mesa',
    'Kit de Ciencia',
    'Set de Pintura',
    'Drone de Juguete',
    'Patineta',
  ],
  Libros: [
    'Novela de Misterio',
    'Libro de Cocina',
    'Manual Técnico',
    'Biografía',
    'Cómic',
    'Libro Infantil Ilustrado',
    'Ensayo Histórico',
    'Guía de Viaje',
    'Poesía Contemporánea',
    'Diccionario',
  ],
  'Belleza y Cuidado Personal': [
    'Crema Hidratante',
    'Shampoo Reparador',
    'Perfume',
    'Secador de Pelo',
    'Kit de Maquillaje',
    'Cepillo Eléctrico',
    'Bloqueador Solar',
    'Set de Manicura',
    'Aceite Esencial',
    'Espejo con Luz',
  ],
  Herramientas: [
    'Taladro Percutor',
    'Set de Destornilladores',
    'Sierra Circular',
    'Caja de Herramientas',
    'Nivel Láser',
    'Llave Ajustable',
    'Amoladora Angular',
    'Multímetro Digital',
    'Escalera Plegable',
    'Compresor de Aire',
  ],
  Jardín: [
    'Cortadora de Césped',
    'Manguera Extensible',
    'Set de Macetas',
    'Kit de Riego por Goteo',
    'Podadora de Ramas',
    'Carretilla',
    'Semillas Orgánicas',
    'Guantes de Jardinería',
    'Fertilizante',
    'Cobertizo Desarmable',
  ],
  Mascotas: [
    'Cama para Perro',
    'Rascador para Gato',
    'Comedero Automático',
    'Correa Retráctil',
    'Juguete Interactivo',
    'Transportadora',
    'Arena Sanitaria',
    'Cepillo para Pelo',
    'Casa para Mascotas',
    'Bebedero Fuente',
  ],
  Automotor: [
    'Cargador Portátil para Auto',
    'Cámara de Retroceso',
    'Soporte para Celular',
    'Aspiradora Portátil',
    'Kit de Limpieza',
    'Cubre Volante',
    'Organizador de Baúl',
    'Parlante Bluetooth para Auto',
    'Luz LED',
    'Cera para Autos',
  ],
  Oficina: [
    'Silla Ergonómica',
    'Escritorio Ajustable',
    'Organizador de Cables',
    'Impresora Multifunción',
    'Lámpara de Escritorio',
    'Set de Carpetas',
    'Pizarra Blanca',
    'Calculadora Científica',
    'Trituradora de Papel',
    'Soporte para Monitor',
  ],
  'Música e Instrumentos': [
    'Guitarra Acústica',
    'Teclado Digital',
    'Micrófono de Condensador',
    'Auriculares de Estudio',
    'Interfaz de Audio',
    'Pedal de Efectos',
    'Amplificador Portátil',
    'Set de Baquetas',
    'Ukelele',
    'Soporte para Partituras',
  ],
  'Alimentos y Bebidas': [
    'Café en Grano',
    'Té Orgánico',
    'Aceite de Oliva Extra Virgen',
    'Miel Natural',
    'Chocolate Artesanal',
    'Snack Saludable',
    'Especias Surtidas',
    'Vino Tinto Reserva',
    'Cerveza Artesanal',
    'Granola Casera',
  ],
};

const BRANDS = [
  'Norlyn',
  'Vertex',
  'Kaelo',
  'Brightwell',
  'Solace',
  'Ferro',
  'Nimbus',
  'Corvid',
  'Halden',
  'Ostra',
  'Quillon',
  'Marrow',
  'Tindal',
  'Voss & Ray',
  'Palisade',
  'Grovemark',
  'Anchorline',
  'Cindermoor',
  'Wrenfield',
  'Solund',
  'Hearthway',
  'Novecraft',
  'Ambervale',
  'Thornbury',
];

const ADJECTIVES = [
  'Premium',
  'Compacto',
  'Profesional',
  'Edición Limitada',
  'Ultra Liviano',
  'Resistente al Agua',
  'Inalámbrico',
  'Ecológico',
  'de Alta Gama',
  'Multifunción',
  'Plegable',
  'Reforzado',
  'Silencioso',
  'de Larga Duración',
  'Ajustable',
  'Antideslizante',
  'de Diseño Nórdico',
  'Térmico',
  'Recargable',
];

const VARIANT_SUFFIXES = ['Talle S', 'Talle M', 'Talle L', 'Talle XL', 'Color Negro', 'Color Blanco', 'Color Azul', 'Color Gris', '500 ml', '1 L', '2 L', 'Pack x2', 'Pack x3'];

const DESCRIPTION_INTROS = [
  'Diseñado para quienes buscan practicidad en el uso diario.',
  'Pensado para un uso intensivo sin perder calidad ni prestaciones.',
  'Ideal tanto para el hogar como para uso profesional.',
  'Combina estilo y funcionalidad en un solo producto.',
  'Una opción confiable para el día a día.',
  'Fabricado con materiales de primera calidad.',
  'Perfecto para regalar o darte un gusto.',
  'Incluye todo lo necesario para empezar a usarlo de inmediato.',
  'Pensado en cada detalle para mejorar tu experiencia de uso.',
  'Un producto pensado para durar, con un diseño simple y funcional.',
];

const DESCRIPTION_FEATURES = [
  'Cuenta con garantía extendida de 12 meses.',
  'Incluye manual de uso en español.',
  'Disponible en varios colores y tamaños.',
  'Su diseño compacto facilita el transporte y el guardado.',
  'Bajo consumo energético comparado con modelos anteriores.',
  'Fácil de limpiar y de mantener con el uso diario.',
  'Compatible con la mayoría de accesorios estándar del mercado.',
  'Certificado bajo normas de calidad internacionales.',
  'Probado en laboratorio para garantizar su durabilidad.',
  'Incluye repuestos adicionales en la caja.',
];

const DESCRIPTION_CLOSERS = [
  '',
  '',
  '',
  '\nNota: el color puede variar levemente según el lote de fabricación.',
  '\nEnvío disponible a todo el país.',
  '\nStock limitado por temporada.',
];

function normalizeForSku(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();
}

function buildName(rng: () => number, category: (typeof CATEGORIES)[number]): string {
  const brand = pick(rng, BRANDS);
  const productType = pick(rng, CATEGORY_PRODUCT_TYPES[category]);
  let name = `${brand} ${productType}`;
  if (chance(rng, 0.55)) name += ` ${pick(rng, ADJECTIVES)}`;
  if (chance(rng, 0.25)) name += ` ${intBetween(rng, 100, 999)}`;
  if (chance(rng, 0.2)) name += ` - ${pick(rng, VARIANT_SUFFIXES)}`;
  return name;
}

function buildDescription(rng: () => number, category: (typeof CATEGORIES)[number], productTypeLower: string): string {
  const intro = pick(rng, DESCRIPTION_INTROS);
  const featureCount = intBetween(rng, 0, 3);
  const features: string[] = [];
  for (let i = 0; i < featureCount; i++) features.push(pick(rng, DESCRIPTION_FEATURES));
  const closer = pick(rng, DESCRIPTION_CLOSERS);
  const category_ = category.toLowerCase();
  const lead = chance(rng, 0.3) ? `${productTypeLower} de la categoría ${category_}. ` : '';
  return `${lead}${intro}${features.length ? ' ' + features.join(' ') : ''}${closer}`;
}

function buildSku(rng: () => number, category: (typeof CATEGORIES)[number]): string {
  const prefix = CATEGORY_PREFIX[category] ?? normalizeForSku(category).slice(0, 3);
  return `${prefix}-${randomAlnum(rng, 5)}-${intBetween(rng, 100, 999)}`;
}

const RELEASE_DATE_START = Date.UTC(2019, 0, 1);
const RELEASE_DATE_END = Date.UTC(2026, 8, 1);

function buildReleaseDate(rng: () => number): string {
  const timestamp = RELEASE_DATE_START + rng() * (RELEASE_DATE_END - RELEASE_DATE_START);
  return new Date(timestamp).toISOString().slice(0, 10);
}

/**
 * Genera un catálogo de productos sintético, determinístico dado un `seed`.
 * Pensado para ejercitar la grilla con variedad realista de tipos y de
 * tamaños de contenido (nombres cortos, descripciones de largo muy variable
 * con saltos de línea explícitos, códigos largos, fechas, moneda, booleanos).
 */
export function generateProductDataset(rowCount: number, seed = 20260912): ProductRecord[] {
  const rng = createSeededRandom(seed);
  const rows: ProductRecord[] = new Array(rowCount);

  for (let i = 0; i < rowCount; i++) {
    const category = pick(rng, CATEGORIES);
    const productType = pick(rng, CATEGORY_PRODUCT_TYPES[category]);
    const stock = chance(rng, 0.08) ? 0 : intBetween(rng, 1, 500);

    rows[i] = {
      id: i + 1,
      name: buildName(rng, category),
      category,
      price: floatBetween(rng, 3, 2500, 2),
      stock,
      rating: floatBetween(rng, 1, 5, 1),
      sku: buildSku(rng, category),
      releaseDate: buildReleaseDate(rng),
      inStock: stock > 0,
      description: buildDescription(rng, category, productType.toLowerCase()),
    };
  }

  return rows;
}

export { CATEGORIES };
