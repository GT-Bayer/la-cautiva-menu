export interface StoreInfo {
  name: string;
  tagline: string;
  address: string;
  neighborhood: string;
  mapsUrl: string;
  whatsappPrimary: string; // E.164 digits without + for wa.me
  whatsappPrimaryDisplay: string;
  whatsappSecondaryDisplay: string;
  phoneSecondaryTel: string;
  hoursSummary: {
    monSat: string;
    sunday: string;
  };
}

export type ItemKind =
  | 'promo'
  | 'sized'        // Chica / Grande (Pizzas, Fugazzetas, Calzones)
  | 'single'       // Precio único directo (Tartas, Postres, Bebidas, Salsas, Porción Fugazzeta)
  | 'sandwich'     // Elige Carne o Pollo
  | 'milanesa'     // Elige Carne o Pollo + Guarnición (Papas fritas, Puré o Ensalada)
  | 'pollo_guarn'  // Elige Guarnición (Papas fritas, Puré o Ensalada)
  | 'pasta';       // Sugiere elegir Salsa opcional

export interface MenuItem {
  id: string;
  category: CategoryId;
  name: string;
  subtitle?: string;
  badge?: string;
  image?: string;
  kind: ItemKind;
  price?: number;       // For single, promo, sandwich, milanesa, pollo_guarn, pasta
  priceCh?: number;     // For sized (Chica)
  priceGr?: number;     // For sized (Grande)
  promoNumber?: number; // 1..6
  promoEmpanadasCount?: number; // Promo 5 includes 6 empanadas!
  allowHalfAndHalf?: boolean;
}

export type CategoryId =
  | 'promos'
  | 'pizzas'
  | 'fugazzetas'
  | 'empanadas'
  | 'calzones'
  | 'sandwiches'
  | 'milanesas'
  | 'pastas'
  | 'salsas'
  | 'tartas'
  | 'postres'
  | 'bebidas';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  note?: string;
  heroImage?: string;
}

export const STORE_INFO: StoreInfo = {
  name: 'La Cautiva',
  tagline: 'Pizzas · Minutas · Pastas',
  address: 'Tonelero 6890',
  neighborhood: 'Liniers, CABA',
  mapsUrl: 'https://maps.google.com/?q=Tonelero+6890,+Liniers,+Buenos+Aires',
  // MODO TEST (tu número 11-3277-8737). Para producción en el local cambiar a: '5491163652933'
  whatsappPrimary: '5491132778737',
  whatsappPrimaryDisplay: '11-6365-2933',
  whatsappSecondaryDisplay: '11-5063-9719',
  phoneSecondaryTel: '+5491150639719',
  hoursSummary: {
    monSat: 'Lunes a Sábados y Feriados: 11:00 a 16:00 hs y 19:00 a 00:00 hs',
    sunday: 'Domingos: 19:00 a 00:00 hs',
  },
};

export const EMPANADA_PRICING = {
  unitId: 'emp-unidad',
  dozenId: 'emp-docena',
  unitPrice: 3000,
  dozenPrice: 34000,
};

export const EMPANADA_FLAVORS: { id: string; name: string; badge?: string }[] = [
  { id: 'carne-cuchillo', name: 'Carne cortada a cuchillo', badge: 'Especial' },
  { id: 'carne', name: 'Carne' },
  { id: 'jyq', name: 'Jamón y Queso' },
  { id: 'pollo', name: 'Pollo' },
  { id: 'queso-cebolla', name: 'Queso y Cebolla' },
  { id: 'humita', name: 'Humita' },
  { id: 'verdura', name: 'Verdura' },
  { id: 'roquefort', name: 'Roquefort' },
  { id: 'capresse', name: 'Capresse' },
];

export const GARNISH_OPTIONS = ['Papas fritas', 'Puré', 'Ensalada'] as const;
export const MEAT_OPTIONS = ['Carne', 'Pollo'] as const;

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'promos',
    label: 'Promos Imperdibles',
    shortLabel: 'Promos',
    note: 'Ideales para compartir · Todas salen calentitas con fainá',
  },
  {
    id: 'pizzas',
    label: 'Pizzas al Molde',
    shortLabel: 'Pizzas',
    note: 'Tamaño Chica o Grande · Podés armar tu pizza Mitad y Mitad',
    heroImage: '/images/pizza-napolitana.jpg',
  },
  {
    id: 'fugazzetas',
    label: 'Fugazzas y Fugazzetas',
    shortLabel: 'Fugazzetas',
    note: 'Bien cargadas de cebolla dorada y muzzarella',
    heroImage: '/images/fugazzeta-rellena.jpg',
  },
  {
    id: 'empanadas',
    label: 'Empanadas',
    shortLabel: 'Empanadas',
    note: 'Armá tu pedido por unidad o aprovechá el descuento automático por docena',
  },
  {
    id: 'sandwiches',
    label: 'Sándwich en Pan de Pizza',
    shortLabel: 'Sándwiches',
    note: 'En pan de pizza recién horneado · A elección de carne o de pollo',
    heroImage: '/images/sandwich-pan-pizza.jpg',
  },
  {
    id: 'milanesas',
    label: 'Milanesas al Plato y Pollos',
    shortLabel: 'Milanesas',
    note: 'Todas incluyen guarnición a elección: papas fritas, puré o ensalada',
    heroImage: '/images/milanesa-napolitana.jpg',
  },
  {
    id: 'calzones',
    label: 'Calzones',
    shortLabel: 'Calzones',
    note: 'Horneados al momento · Tamaño Chico o Grande',
  },
  {
    id: 'pastas',
    label: 'Pastas Caseras',
    shortLabel: 'Pastas',
    note: 'Elegí tu pasta y sumale la salsa que más te guste',
  },
  {
    id: 'salsas',
    label: 'Salsas',
    shortLabel: 'Salsas',
    note: 'Para acompañar tus pastas o pedir aparte',
  },
  {
    id: 'tartas',
    label: 'Tartas Individuales',
    shortLabel: 'Tartas',
  },
  {
    id: 'postres',
    label: 'Postres Caseros',
    shortLabel: 'Postres',
  },
  {
    id: 'bebidas',
    label: 'Bebidas y Cervezas',
    shortLabel: 'Bebidas',
    note: 'Gaseosas grandes 1.75L, línea 600ml, aguas saborizadas y latas bien frías',
  },
];

export const MENU_ITEMS: MenuItem[] = [
  // ================= PROMOS =================
  {
    id: 'promo-1',
    category: 'promos',
    promoNumber: 1,
    name: '2 Muzza + 2 Fainá',
    subtitle: '2 Pizzas Grandes de Muzzarella + 2 porciones de Fainá',
    badge: 'Clásica',
    image: '/images/pizza-mixta.jpg',
    kind: 'promo',
    price: 45000,
  },
  {
    id: 'promo-2',
    category: 'promos',
    promoNumber: 2,
    name: '1 Napo + 1 Muzza + 2 Fainá',
    subtitle: '1 Napolitana Grande + 1 Muzzarella Grande + 2 porciones de Fainá',
    badge: 'Más pedida',
    image: '/images/pizza-napolitana.jpg',
    kind: 'promo',
    price: 50000,
  },
  {
    id: 'promo-3',
    category: 'promos',
    promoNumber: 3,
    name: 'Calabresa + Muzza + 2 Fainá',
    subtitle: '1 Calabresa Grande + 1 Muzzarella Grande + 2 porciones de Fainá',
    kind: 'promo',
    price: 51000,
  },
  {
    id: 'promo-4',
    category: 'promos',
    promoNumber: 4,
    name: 'Jamón y Morrón + Muzza + 2 Fainá',
    subtitle: '1 Jamón y Morrón Grande + 1 Muzzarella Grande + 2 porciones de Fainá',
    kind: 'promo',
    price: 52000,
  },
  {
    id: 'promo-5',
    category: 'promos',
    promoNumber: 5,
    name: '1 Muzza + 6 Empanadas + 2 Fainá',
    subtitle: '1 Muzzarella Grande + 6 Empanadas a elección + 2 porciones de Fainá',
    badge: 'Elegís gustos',
    kind: 'promo',
    price: 40000,
    promoEmpanadasCount: 6,
  },
  {
    id: 'promo-6',
    category: 'promos',
    promoNumber: 6,
    name: 'Fugazzeta + Muzza + 2 Fainá',
    subtitle: '1 Fugazzeta + 1 Muzzarella Grande + 2 porciones de Fainá',
    image: '/images/fugazzeta-rellena.jpg',
    kind: 'promo',
    price: 51000,
  },

  // ================= PIZZAS =================
  {
    id: 'piz-muzzarella',
    category: 'pizzas',
    name: 'Muzzarella',
    subtitle: 'Salsa de tomate, abundante muzzarella, aceitunas y orégano',
    badge: 'Clásica',
    kind: 'sized',
    priceCh: 21000,
    priceGr: 23000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-anchoas',
    category: 'pizzas',
    name: 'Anchoas',
    kind: 'sized',
    priceCh: 21000,
    priceGr: 23000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-mixta',
    category: 'pizzas',
    name: 'Mixta',
    subtitle: 'Muzzarella con salsa de tomate especial y aceitunas verdes',
    image: '/images/pizza-mixta.jpg',
    kind: 'sized',
    priceCh: 21000,
    priceGr: 23000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-pizzaiola',
    category: 'pizzas',
    name: 'Pizzaiola',
    kind: 'sized',
    priceCh: 18000,
    priceGr: 21000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-cancha',
    category: 'pizzas',
    name: 'Pizza de Cancha',
    subtitle: 'Salsa de tomate condimentada, ajo y perejil fresco (sin queso)',
    kind: 'sized',
    priceCh: 19000,
    priceGr: 22000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-morrones',
    category: 'pizzas',
    name: 'Morrones',
    kind: 'sized',
    priceCh: 25000,
    priceGr: 28000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-jamon',
    category: 'pizzas',
    name: 'Jamón',
    kind: 'sized',
    priceCh: 25000,
    priceGr: 28000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-champinon',
    category: 'pizzas',
    name: 'Champiñón',
    kind: 'sized',
    priceCh: 26000,
    priceGr: 29000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-napolitana',
    category: 'pizzas',
    name: 'Napolitana',
    subtitle: 'Muzzarella, rodajas de tomate fresco, ajo, perejil y aceitunas',
    badge: 'Favorita',
    image: '/images/pizza-napolitana.jpg',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-jamon-morron',
    category: 'pizzas',
    name: 'Jamón y Morrón',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-calabresa',
    category: 'pizzas',
    name: 'Calabresa',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-verdura',
    category: 'pizzas',
    name: 'Verdura',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-provolone',
    category: 'pizzas',
    name: 'Provolone',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-roquefort',
    category: 'pizzas',
    name: 'Roquefort',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-anana',
    category: 'pizzas',
    name: 'Ananá',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-champinon-caruso',
    category: 'pizzas',
    name: 'Champiñón a la Caruso',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-primavera',
    category: 'pizzas',
    name: 'Primavera',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-pizzaiola-roquefort',
    category: 'pizzas',
    name: 'Pizzaiola al Roquefort',
    kind: 'sized',
    priceCh: 28000,
    priceGr: 31000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-veneciana',
    category: 'pizzas',
    name: 'Veneciana',
    kind: 'sized',
    priceCh: 28000,
    priceGr: 31000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-romana',
    category: 'pizzas',
    name: 'Romana',
    kind: 'sized',
    priceCh: 28000,
    priceGr: 31000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-panceta',
    category: 'pizzas',
    name: 'Panceta',
    kind: 'sized',
    priceCh: 29000,
    priceGr: 32000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-caprese',
    category: 'pizzas',
    name: 'Caprese',
    kind: 'sized',
    priceCh: 29000,
    priceGr: 32000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-palmitos',
    category: 'pizzas',
    name: 'Palmitos',
    kind: 'sized',
    priceCh: 30000,
    priceGr: 33000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-jamon-huevo',
    category: 'pizzas',
    name: 'Jamón y Huevo',
    kind: 'sized',
    priceCh: 30000,
    priceGr: 33000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-4-quesos',
    category: 'pizzas',
    name: '4 Quesos',
    kind: 'sized',
    priceCh: 30000,
    priceGr: 33000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-palmitos-roquefort',
    category: 'pizzas',
    name: 'Palmitos al Roquefort',
    kind: 'sized',
    priceCh: 32000,
    priceGr: 35000,
    allowHalfAndHalf: true,
  },
  {
    id: 'piz-la-cautiva',
    category: 'pizzas',
    name: 'La Cautiva',
    subtitle: 'Especialidad de la casa',
    badge: 'De la Casa',
    kind: 'sized',
    priceCh: 32000,
    priceGr: 35000,
    allowHalfAndHalf: true,
  },

  // ================= FUGAZZETAS =================
  {
    id: 'fug-fugazza',
    category: 'fugazzetas',
    name: 'Fugazza',
    kind: 'sized',
    priceCh: 16000,
    priceGr: 18000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-italiana',
    category: 'fugazzetas',
    name: 'Fugazza Italiana',
    kind: 'sized',
    priceCh: 23500,
    priceGr: 26000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-espanola',
    category: 'fugazzetas',
    name: 'Fugazza Española',
    kind: 'sized',
    priceCh: 23500,
    priceGr: 26000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-americana',
    category: 'fugazzetas',
    name: 'Fugazza Americana',
    kind: 'sized',
    priceCh: 25000,
    priceGr: 28000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-al-roquefort',
    category: 'fugazzetas',
    name: 'Fugazza al Roquefort',
    kind: 'sized',
    priceCh: 25000,
    priceGr: 28000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-fugazzeta',
    category: 'fugazzetas',
    name: 'Fugazzeta',
    subtitle: 'Rellena con abundante muzzarella, cebolla dorada al horno y aceitunas',
    badge: 'Imperdible',
    image: '/images/fugazzeta-rellena.jpg',
    kind: 'sized',
    priceCh: 26000,
    priceGr: 29000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-con-jamon',
    category: 'fugazzetas',
    name: 'Fugazzeta con Jamón',
    kind: 'sized',
    priceCh: 29000,
    priceGr: 32000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-calabresa',
    category: 'fugazzetas',
    name: 'Fugazzeta Calabresa',
    kind: 'sized',
    priceCh: 29000,
    priceGr: 32000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-roquefort',
    category: 'fugazzetas',
    name: 'Fugazzeta Roquefort',
    kind: 'sized',
    priceCh: 31000,
    priceGr: 34000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-especial',
    category: 'fugazzetas',
    name: 'Fugazzeta Especial',
    subtitle: 'Rellena bien alta con cebolla dorada y morrones asados',
    badge: 'Especial',
    image: '/images/fugazzeta-morrones.jpg',
    kind: 'sized',
    priceCh: 31000,
    priceGr: 34000,
    allowHalfAndHalf: true,
  },
  {
    id: 'fug-porcion',
    category: 'fugazzetas',
    name: 'Porción de Fugazzeta',
    subtitle: 'Porción individual al corte',
    kind: 'single',
    price: 5500,
  },

  // ================= SANDWICH EN PAN DE PIZZA =================
  {
    id: 'san-simple',
    category: 'sandwiches',
    name: 'Sándwich en Pan de Pizza Simple',
    subtitle: 'A elección: de carne o de pollo',
    kind: 'sandwich',
    price: 22000,
  },
  {
    id: 'san-jyq',
    category: 'sandwiches',
    name: 'Sándwich en Pan de Pizza Jamón y Queso',
    subtitle: 'De carne o de pollo, con jamón y queso fundido',
    kind: 'sandwich',
    price: 23000,
  },
  {
    id: 'san-completo',
    category: 'sandwiches',
    name: 'Sándwich en Pan de Pizza Completo',
    subtitle: 'De carne o de pollo en pan de pizza recién horneado',
    badge: 'Súper abundante',
    image: '/images/sandwich-pan-pizza.jpg',
    kind: 'sandwich',
    price: 25000,
  },
  {
    id: 'san-napolitano',
    category: 'sandwiches',
    name: 'Sándwich en Pan de Pizza Napolitano',
    subtitle: 'De carne o de pollo, salsa, jamón y muzzarella gratinada',
    kind: 'sandwich',
    price: 25000,
  },

  // ================= MILANESAS AL PLATO Y POLLOS =================
  {
    id: 'mil-sola',
    category: 'milanesas',
    name: 'Milanesa al Plato Sola',
    subtitle: 'De carne o de pollo · Incluye fritas, puré o ensalada',
    kind: 'milanesa',
    price: 22000,
  },
  {
    id: 'mil-napolitana',
    category: 'milanesas',
    name: 'Milanesa a la Napolitana',
    subtitle: 'De carne o de pollo con salsa, jamón y muzzarella · Incluye guarnición',
    badge: 'Estrella del local',
    image: '/images/milanesa-napolitana.jpg',
    kind: 'milanesa',
    price: 25000,
  },
  {
    id: 'mil-fugazzeta',
    category: 'milanesas',
    name: 'Milanesa a la Fugazzeta',
    subtitle: 'De carne o de pollo con muzzarella y cebolla · Incluye guarnición',
    kind: 'milanesa',
    price: 25000,
  },
  {
    id: 'mil-4-quesos',
    category: 'milanesas',
    name: 'Milanesa 4 Quesos',
    subtitle: 'De carne o de pollo · Incluye fritas, puré o ensalada',
    kind: 'milanesa',
    price: 25000,
  },
  {
    id: 'mil-suiza',
    category: 'milanesas',
    name: 'Milanesa Suiza',
    subtitle: 'De carne o de pollo · Incluye fritas, puré o ensalada',
    kind: 'milanesa',
    price: 25000,
  },
  {
    id: 'mil-roquefort',
    category: 'milanesas',
    name: 'Milanesa al Roquefort',
    subtitle: 'De carne o de pollo · Incluye fritas, puré o ensalada',
    kind: 'milanesa',
    price: 25000,
  },
  {
    id: 'pol-grille',
    category: 'milanesas',
    name: 'Pollo Grillé',
    subtitle: 'Incluye guarnición: papas fritas, puré o ensalada',
    kind: 'pollo_guarn',
    price: 22000,
  },
  {
    id: 'pol-spiedo',
    category: 'milanesas',
    name: 'Pollo al Spiedo',
    subtitle: 'Entero con guarnición incluida: papas fritas, puré o ensalada',
    badge: 'Para compartir',
    kind: 'pollo_guarn',
    price: 36000,
  },

  // ================= CALZONES =================
  {
    id: 'cal-napolitano',
    category: 'calzones',
    name: 'Calzón Napolitano',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },
  {
    id: 'cal-roquefort',
    category: 'calzones',
    name: 'Calzón Roquefort',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },
  {
    id: 'cal-milan',
    category: 'calzones',
    name: 'Calzón Milán',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },
  {
    id: 'cal-la-cautiva',
    category: 'calzones',
    name: 'Calzón La Cautiva',
    badge: 'De la Casa',
    kind: 'sized',
    priceCh: 29000,
    priceGr: 32000,
  },
  {
    id: 'cal-provolone',
    category: 'calzones',
    name: 'Calzón Provolone',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },
  {
    id: 'cal-calabresa',
    category: 'calzones',
    name: 'Calzón Calabresa',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },
  {
    id: 'cal-jamon',
    category: 'calzones',
    name: 'Calzón Jamón',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },
  {
    id: 'cal-jamon-morron',
    category: 'calzones',
    name: 'Calzón Jamón y Morrón',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },
  {
    id: 'cal-4-quesos',
    category: 'calzones',
    name: 'Calzón 4 Quesos',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },
  {
    id: 'cal-palmitos',
    category: 'calzones',
    name: 'Calzón Palmitos',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },
  {
    id: 'cal-champinon',
    category: 'calzones',
    name: 'Calzón Champiñón',
    kind: 'sized',
    priceCh: 27000,
    priceGr: 30000,
  },

  // ================= PASTAS =================
  {
    id: 'pas-tallarines',
    category: 'pastas',
    name: 'Tallarines',
    subtitle: 'Podés agregarle salsa a elección al sumar al pedido',
    kind: 'pasta',
    price: 8500,
  },
  {
    id: 'pas-noquis',
    category: 'pastas',
    name: 'Ñoquis',
    subtitle: 'Podés agregarle salsa a elección al sumar al pedido',
    kind: 'pasta',
    price: 8500,
  },
  {
    id: 'pas-ravioles',
    category: 'pastas',
    name: 'Ravioles',
    subtitle: 'Podés agregarle salsa a elección al sumar al pedido',
    kind: 'pasta',
    price: 9500,
  },
  {
    id: 'pas-canelones',
    category: 'pastas',
    name: 'Canelones',
    subtitle: 'Podés agregarle salsa a elección al sumar al pedido',
    kind: 'pasta',
    price: 9500,
  },

  // ================= SALSAS =================
  {
    id: 'sal-fileto',
    category: 'salsas',
    name: 'Salsa Fileto',
    kind: 'single',
    price: 5000,
  },
  {
    id: 'sal-blanca',
    category: 'salsas',
    name: 'Salsa Blanca',
    kind: 'single',
    price: 5000,
  },
  {
    id: 'sal-rosa',
    category: 'salsas',
    name: 'Salsa Rosa',
    kind: 'single',
    price: 5000,
  },
  {
    id: 'sal-mixta',
    category: 'salsas',
    name: 'Salsa Mixta',
    kind: 'single',
    price: 5000,
  },
  {
    id: 'sal-bolognesa',
    category: 'salsas',
    name: 'Salsa Bolognesa',
    kind: 'single',
    price: 6000,
  },
  {
    id: 'sal-estofado',
    category: 'salsas',
    name: 'Salsa Estofado',
    badge: 'Casero',
    kind: 'single',
    price: 8000,
  },

  // ================= TARTAS =================
  {
    id: 'tar-jyq-tomate',
    category: 'tartas',
    name: 'Tarta de Jamón, Queso y Tomate',
    kind: 'single',
    price: 9000,
  },
  {
    id: 'tar-pollo',
    category: 'tartas',
    name: 'Tarta de Pollo',
    kind: 'single',
    price: 9000,
  },
  {
    id: 'tar-verdura',
    category: 'tartas',
    name: 'Tarta de Verdura',
    kind: 'single',
    price: 9000,
  },

  // ================= POSTRES =================
  {
    id: 'pos-flan',
    category: 'postres',
    name: 'Flan Casero',
    kind: 'single',
    price: 4500,
  },
  {
    id: 'pos-flan-completo',
    category: 'postres',
    name: 'Flan con Dulce o Crema',
    subtitle: 'Con dulce de leche, crema o mixto',
    kind: 'single',
    price: 7500,
  },
  {
    id: 'pos-budin',
    category: 'postres',
    name: 'Budín de Pan',
    kind: 'single',
    price: 5000,
  },
  {
    id: 'pos-chocotorta',
    category: 'postres',
    name: 'Chocotorta',
    kind: 'single',
    price: 8000,
  },
  {
    id: 'pos-tiramisu',
    category: 'postres',
    name: 'Tiramisú',
    kind: 'single',
    price: 8000,
  },
  {
    id: 'pos-oreo',
    category: 'postres',
    name: 'Postre Oreo',
    kind: 'single',
    price: 8000,
  },

  // ================= BEBIDAS Y LATAS =================
  {
    id: 'beb-coca-175',
    category: 'bebidas',
    name: 'Coca-Cola 1.75L',
    kind: 'single',
    price: 6500,
  },
  {
    id: 'beb-coca-zero-175',
    category: 'bebidas',
    name: 'Coca-Cola Zero 1.75L',
    kind: 'single',
    price: 6500,
  },
  {
    id: 'beb-sprite-175',
    category: 'bebidas',
    name: 'Sprite 1.75L',
    kind: 'single',
    price: 6500,
  },
  {
    id: 'beb-fanta-175',
    category: 'bebidas',
    name: 'Fanta 1.75L',
    kind: 'single',
    price: 6500,
  },
  {
    id: 'beb-levite-grande',
    category: 'bebidas',
    name: 'Levité Grande',
    kind: 'single',
    price: 4000,
  },
  {
    id: 'beb-agua-grande',
    category: 'bebidas',
    name: 'Agua Mineral',
    kind: 'single',
    price: 4000,
  },
  {
    id: 'beb-coca-600',
    category: 'bebidas',
    name: 'Coca-Cola 600ml',
    kind: 'single',
    price: 3500,
  },
  {
    id: 'beb-coca-zero-600',
    category: 'bebidas',
    name: 'Coca-Cola Zero 600ml',
    kind: 'single',
    price: 3500,
  },
  {
    id: 'beb-sprite-600',
    category: 'bebidas',
    name: 'Sprite 600ml',
    kind: 'single',
    price: 3500,
  },
  {
    id: 'beb-levite-600',
    category: 'bebidas',
    name: 'Levité 600ml',
    kind: 'single',
    price: 3500,
  },
  {
    id: 'lat-heineken',
    category: 'bebidas',
    name: 'Cerveza Heineken (Lata)',
    badge: 'Lata',
    kind: 'single',
    price: 6500,
  },
  {
    id: 'lat-stella',
    category: 'bebidas',
    name: 'Cerveza Stella Artois (Lata)',
    badge: 'Lata',
    kind: 'single',
    price: 5000,
  },
  {
    id: 'lat-quilmes',
    category: 'bebidas',
    name: 'Cerveza Quilmes (Lata)',
    badge: 'Lata',
    kind: 'single',
    price: 4500,
  },
];

export function formatARS(amount: number): string {
  return '$' + amount.toLocaleString('es-AR');
}
