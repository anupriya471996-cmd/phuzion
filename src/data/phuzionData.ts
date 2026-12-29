import {CafeSettings, HighlightLabel, MenuItem, MenuSection} from '../types';

export const ORIGINAL_MENU_PHOTOS = [
  {
    src: '/assets/aistudio/Image_261229_220407_ee1840d4.jpeg',
    title: 'Food Menu',
    caption: 'Toasties, Burger, Sandwich, Garlic Bread, Maggie, Pasta, Pizza, Momos & Pakode',
  },
  {
    src: '/assets/aistudio/Image_261229_220416_5cff9317.jpeg',
    title: 'Cafe Menu',
    caption: 'Hot Sip Offs, Cold Sip Offs, Mojito Special & Ice Tea Special',
  },
];

export const HIGHLIGHT_LABELS: HighlightLabel[] = [
  'Bestseller',
  "Chef's Pick",
  'Popular',
  'New',
];

export const CATEGORY_ORDER: {name: string; section: MenuSection; emoji: string}[] = [
  {name: 'Toasties', section: 'Food Menu', emoji: '🍞'},
  {name: 'Burger', section: 'Food Menu', emoji: '🍔'},
  {name: 'Sandwich', section: 'Food Menu', emoji: '🥪'},
  {name: 'Garlic Bread', section: 'Food Menu', emoji: '🧄'},
  {name: 'Maggie', section: 'Food Menu', emoji: '🍜'},
  {name: 'Pasta', section: 'Food Menu', emoji: '🍝'},
  {name: 'Pizza', section: 'Food Menu', emoji: '🍕'},
  {name: 'Momos', section: 'Food Menu', emoji: '🥟'},
  {name: 'Pakode', section: 'Food Menu', emoji: '🥔'},
  {name: 'Hot Sip Offs', section: 'Cafe Menu', emoji: '☕'},
  {name: 'Cold Sip Offs', section: 'Cafe Menu', emoji: '🧋'},
  {name: 'Mojito Special', section: 'Cafe Menu', emoji: '🍹'},
  {name: 'Ice Tea Special', section: 'Cafe Menu', emoji: '🧊'},
];

const CATEGORY_EMOJI_MAP = new Map(CATEGORY_ORDER.map((c) => [c.name, c.emoji]));

export function getCategoryEmoji(category: string): string {
  return CATEGORY_EMOJI_MAP.get(category) || '🍽️';
}

export const DEFAULT_SETTINGS: CafeSettings = {
  name: 'Phuzion',
  tagline: 'The Cafe Bakery',
  countryCode: '91',
  whatsappNumber: '9783390253',
  currency: '₹',
  address: 'Dine-in & Bakery Counter',
  greetingNote: 'Freshly prepared to order. Please share any spice or sugar preference below.',
  zones: [
    {
      id: 'ground',
      slug: 'ground',
      label: 'Ground',
      subtitle: 'Ground Floor Seating',
    },
    {
      id: 'second',
      slug: 'second',
      label: 'Second',
      subtitle: 'Second Floor Lounge',
    },
    {
      id: 'terrace',
      slug: 'terrace',
      label: 'Terrace',
      subtitle: 'Open Terrace Seating',
    },
  ],
  publicBaseUrl: 'https://phuzion.anupriya471996.workers.dev',
  upiId: '9783390253@ptaxis',
  adminPin: '2026',
};

export const DEFAULT_MENU: MenuItem[] = [
  // TOASTIES
  {id: 'butter-toast', name: 'Butter Toast', section: 'Food Menu', category: 'Toasties', price: 70, emoji: '🧈', available: true},
  {id: 'butter-sugar-toast', name: 'Butter Sugar Toast', section: 'Food Menu', category: 'Toasties', price: 80, emoji: '🍞', available: true},
  {id: 'maska-bun', name: 'Maska Bun', section: 'Food Menu', category: 'Toasties', price: 70, emoji: '🥯', available: true},

  // BURGER
  {id: 'aloo-tikki-burger', name: 'Aloo Tikki Burger', section: 'Food Menu', category: 'Burger', price: 80, emoji: '🍔', available: true},
  {id: 'veg-burger', name: 'Veg Burger', section: 'Food Menu', category: 'Burger', price: 90, emoji: '🥬', available: true},
  {id: 'tandoori-burger', name: 'Tandoori Burger', section: 'Food Menu', category: 'Burger', price: 100, emoji: '🔥', available: true},
  {id: 'aloo-tikki-cheese-burger', name: 'Aloo Tikki Cheese Burger', section: 'Food Menu', category: 'Burger', price: 110, emoji: '🧀', available: true},
  {id: 'double-aloo-tikki-burger', name: 'Double Aloo Tikki Burger', section: 'Food Menu', category: 'Burger', price: 140, emoji: '🍔', available: true},

  // SANDWICH
  {id: 'veg-sandwich', name: 'Veg Sandwich', section: 'Food Menu', category: 'Sandwich', price: 80, emoji: '🥪', available: true},
  {id: 'veg-cheese-sandwich', name: 'Veg Cheese Sandwich', section: 'Food Menu', category: 'Sandwich', price: 90, emoji: '🧀', available: true},
  {id: 'veg-grilled-sandwich', name: 'Veg Grilled Sandwich', section: 'Food Menu', category: 'Sandwich', price: 110, emoji: '🥪', available: true},
  {id: 'veg-grilled-cheese-sandwich', name: 'Veg Grilled Cheese Sandwich', section: 'Food Menu', category: 'Sandwich', price: 130, emoji: '🔥', available: true},
  {id: 'cheese-corn-grilled-sandwich', name: 'Cheese Corn Grilled Sandwich', section: 'Food Menu', category: 'Sandwich', price: 140, emoji: '🌽', available: true},
  {id: 'paneer-grilled-sandwich', name: 'Paneer Grilled Sandwich', section: 'Food Menu', category: 'Sandwich', price: 140, emoji: '🥪', available: true},
  {id: 'paneer-grilled-cheese-sandwich', name: 'Paneer Grilled Cheese Sandwich', section: 'Food Menu', category: 'Sandwich', price: 160, emoji: '🧀', featured: true, highlightLabel: 'Popular', available: true},

  // GARLIC BREAD
  {id: 'cheese-garlic-bread', name: 'Cheese Garlic Bread', section: 'Food Menu', category: 'Garlic Bread', price: 130, emoji: '🧄', available: true},
  {id: 'cheese-corn-garlic-bread', name: 'Cheese Corn Garlic Bread', section: 'Food Menu', category: 'Garlic Bread', price: 140, emoji: '🌽', available: true},
  {id: 'otc-garlic-bread', name: 'OTC Garlic Bread', section: 'Food Menu', category: 'Garlic Bread', price: 150, emoji: '🥖', available: true},

  // MAGGIE
  {id: 'masala-maggie', name: 'Masala Maggie', section: 'Food Menu', category: 'Maggie', price: 60, emoji: '🍜', available: true},
  {id: 'veg-maggie', name: 'Veg Maggie', section: 'Food Menu', category: 'Maggie', price: 70, emoji: '🥦', available: true},
  {id: 'peri-peri-maggie', name: 'Peri Peri Maggie', section: 'Food Menu', category: 'Maggie', price: 90, emoji: '🌶️', available: true},
  {id: 'cheese-maggie', name: 'Cheese Maggie', section: 'Food Menu', category: 'Maggie', price: 110, emoji: '🍜', featured: true, highlightLabel: 'Bestseller', available: true},
  {id: 'noodles', name: 'Noodles', section: 'Food Menu', category: 'Maggie', price: 120, emoji: '🥢', available: true},
  {id: 'spring-roll', name: 'Spring Roll', section: 'Food Menu', category: 'Maggie', price: 120, emoji: '🌯', available: true},
  {id: 'honey-chilli-potato', name: 'Honey Chilli Potato', section: 'Food Menu', category: 'Maggie', price: 180, emoji: '🍯', available: true},

  // PASTA
  {id: 'red-sauce-pasta', name: 'Red Sauce Pasta', section: 'Food Menu', category: 'Pasta', price: 160, emoji: '🍅', available: true},
  {id: 'white-sauce-pasta', name: 'White Sauce Pasta', section: 'Food Menu', category: 'Pasta', price: 180, emoji: '🍝', available: true},
  {id: 'pink-sauce-pasta', name: 'Pink Sauce Pasta', section: 'Food Menu', category: 'Pasta', price: 200, emoji: '🍝', available: true},

  // PIZZA
  {id: 'margherita-pizza', name: 'Margherita Pizza', section: 'Food Menu', category: 'Pizza', price: 140, emoji: '🍕', available: true},
  {id: 'onion-pizza', name: 'Onion Pizza', section: 'Food Menu', category: 'Pizza', price: 150, emoji: '🧅', available: true},
  {id: 'capsicum-pizza', name: 'Capsicum Pizza', section: 'Food Menu', category: 'Pizza', price: 150, emoji: '🫑', available: true},
  {id: 'otc-pizza', name: 'OTC Pizza', section: 'Food Menu', category: 'Pizza', price: 180, emoji: '🍕', available: true},
  {id: 'corn-pizza', name: 'Corn Pizza', section: 'Food Menu', category: 'Pizza', price: 180, emoji: '🌽', available: true},
  {id: 'paneer-pizza', name: 'Paneer Pizza', section: 'Food Menu', category: 'Pizza', price: 210, emoji: '🍕', featured: true, highlightLabel: "Chef's Pick", available: true},

  // MOMOS
  {id: 'steam-momos', name: 'Steam Momos', section: 'Food Menu', category: 'Momos', price: 100, emoji: '🥟', available: true},
  {id: 'fried-momos', name: 'Fried Momos', section: 'Food Menu', category: 'Momos', price: 120, emoji: '🥟', available: true},
  {id: 'kurkure-momos', name: 'Kurkure Momos', section: 'Food Menu', category: 'Momos', price: 150, emoji: '🥟', featured: true, highlightLabel: 'Popular', available: true},

  // PAKODE
  {id: 'aloo-pakode', name: 'Aloo Pakode', section: 'Food Menu', category: 'Pakode', price: 60, emoji: '🥔', available: true},
  {id: 'onion-pakode', name: 'Onion Pakode', section: 'Food Menu', category: 'Pakode', price: 60, emoji: '🧅', available: true},
  {id: 'paneer-pakode', name: 'Paneer Pakode', section: 'Food Menu', category: 'Pakode', price: 130, emoji: '🧀', available: true},

  // HOT SIP OFFS
  {id: 'normal-tea', name: 'Normal Tea', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 30, emoji: '🍵', available: true},
  {id: 'ginger-tea', name: 'Ginger Tea', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 40, emoji: '🫚', available: true},
  {id: 'hot-coffee', name: 'Hot Coffee', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 50, emoji: '☕', available: true},
  {id: 'ginger-lemon-tea', name: 'Ginger Lemon Tea', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 70, emoji: '🍋', available: true},
  {id: 'hot-chocolate', name: 'Hot Chocolate', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 120, emoji: '🍫', available: true},
  {id: 'chocolate-bomber', name: 'Chocolate Bomber', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 130, emoji: '🍫', available: true},

  // COLD SIP OFFS
  {
    id: 'cold-coffee-without-ice-cream',
    name: 'Cold Coffee without Ice Cream',
    section: 'Cafe Menu',
    category: 'Cold Sip Offs',
    price: 50,
    emoji: '☕',
    variants: [
      {label: 'S', price: 50},
      {label: 'M', price: 70},
      {label: 'L', price: 90},
    ],
    available: true,
  },
  {
    id: 'cold-coffee-with-ice-cream',
    name: 'Cold Coffee with Ice Cream',
    section: 'Cafe Menu',
    category: 'Cold Sip Offs',
    price: 70,
    emoji: '🧋',
    featured: true,
    highlightLabel: 'Bestseller',
    variants: [
      {label: 'S', price: 70},
      {label: 'M', price: 90},
      {label: 'L', price: 110},
    ],
    available: true,
  },
  {id: 'brownie-feast', name: 'Brownie Feast', section: 'Cafe Menu', category: 'Cold Sip Offs', price: 150, emoji: '🍰', available: true},
  {id: 'classic-lemonade', name: 'Classic Lemonade', section: 'Cafe Menu', category: 'Cold Sip Offs', price: 100, emoji: '🍋', available: true},

  // MOJITO SPECIAL
  {id: 'virgin-mojito', name: 'Virgin Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, emoji: '🍹', featured: true, highlightLabel: 'Popular', available: true},
  {id: 'strawberry-mojito', name: 'Strawberry Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, emoji: '🍓', available: true},
  {id: 'watermelon-mojito', name: 'Watermelon Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, emoji: '🍉', available: true},
  {id: 'black-current-mojito', name: 'Black Current Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, emoji: '🍇', available: true},
  {id: 'blueberry-mojito', name: 'Blueberry Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, emoji: '🫐', available: true},
  {id: 'blue-lagoon', name: 'Blue Lagoon', section: 'Cafe Menu', category: 'Mojito Special', price: 130, emoji: '🌊', available: true},

  // ICE TEA SPECIAL
  {id: 'ice-tea', name: 'Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 120, emoji: '🧊', available: true},
  {id: 'peach-ice-tea', name: 'Peach Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 120, emoji: '🍑', available: true},
  {id: 'black-current-ice-tea', name: 'Black Current Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 130, emoji: '🍇', available: true},
  {id: 'watermelon-ice-tea', name: 'Watermelon Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 130, emoji: '🍉', available: true},
  {id: 'red-bull-ice-tea', name: 'Red Bull Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 250, emoji: '⚡', available: true},
];
