import {CafeSettings, MenuItem, MenuSection} from '../types';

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

export const CATEGORY_ORDER: {name: string; section: MenuSection}[] = [
  {name: 'Toasties', section: 'Food Menu'},
  {name: 'Burger', section: 'Food Menu'},
  {name: 'Sandwich', section: 'Food Menu'},
  {name: 'Garlic Bread', section: 'Food Menu'},
  {name: 'Maggie', section: 'Food Menu'},
  {name: 'Pasta', section: 'Food Menu'},
  {name: 'Pizza', section: 'Food Menu'},
  {name: 'Momos', section: 'Food Menu'},
  {name: 'Pakode', section: 'Food Menu'},
  {name: 'Hot Sip Offs', section: 'Cafe Menu'},
  {name: 'Cold Sip Offs', section: 'Cafe Menu'},
  {name: 'Mojito Special', section: 'Cafe Menu'},
  {name: 'Ice Tea Special', section: 'Cafe Menu'},
];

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
};

export const DEFAULT_MENU: MenuItem[] = [
  // TOASTIES
  {id: 'butter-toast', name: 'Butter Toast', section: 'Food Menu', category: 'Toasties', price: 70, available: true},
  {id: 'butter-sugar-toast', name: 'Butter Sugar Toast', section: 'Food Menu', category: 'Toasties', price: 80, available: true},
  {id: 'maska-bun', name: 'Maska Bun', section: 'Food Menu', category: 'Toasties', price: 70, available: true},

  // BURGER
  {id: 'aloo-tikki-burger', name: 'Aloo Tikki Burger', section: 'Food Menu', category: 'Burger', price: 80, available: true},
  {id: 'veg-burger', name: 'Veg Burger', section: 'Food Menu', category: 'Burger', price: 90, available: true},
  {id: 'tandoori-burger', name: 'Tandoori Burger', section: 'Food Menu', category: 'Burger', price: 100, available: true},
  {id: 'aloo-tikki-cheese-burger', name: 'Aloo Tikki Cheese Burger', section: 'Food Menu', category: 'Burger', price: 110, available: true},
  {id: 'double-aloo-tikki-burger', name: 'Double Aloo Tikki Burger', section: 'Food Menu', category: 'Burger', price: 140, available: true},

  // SANDWICH
  {id: 'veg-sandwich', name: 'Veg Sandwich', section: 'Food Menu', category: 'Sandwich', price: 80, available: true},
  {id: 'veg-cheese-sandwich', name: 'Veg Cheese Sandwich', section: 'Food Menu', category: 'Sandwich', price: 90, available: true},
  {id: 'veg-grilled-sandwich', name: 'Veg Grilled Sandwich', section: 'Food Menu', category: 'Sandwich', price: 110, available: true},
  {id: 'veg-grilled-cheese-sandwich', name: 'Veg Grilled Cheese Sandwich', section: 'Food Menu', category: 'Sandwich', price: 130, available: true},
  {id: 'cheese-corn-grilled-sandwich', name: 'Cheese Corn Grilled Sandwich', section: 'Food Menu', category: 'Sandwich', price: 140, available: true},
  {id: 'paneer-grilled-sandwich', name: 'Paneer Grilled Sandwich', section: 'Food Menu', category: 'Sandwich', price: 140, available: true},
  {id: 'paneer-grilled-cheese-sandwich', name: 'Paneer Grilled Cheese Sandwich', section: 'Food Menu', category: 'Sandwich', price: 160, available: true},

  // GARLIC BREAD
  {id: 'cheese-garlic-bread', name: 'Cheese Garlic Bread', section: 'Food Menu', category: 'Garlic Bread', price: 130, available: true},
  {id: 'cheese-corn-garlic-bread', name: 'Cheese Corn Garlic Bread', section: 'Food Menu', category: 'Garlic Bread', price: 140, available: true},
  {id: 'otc-garlic-bread', name: 'OTC Garlic Bread', section: 'Food Menu', category: 'Garlic Bread', price: 150, available: true},

  // MAGGIE
  {id: 'masala-maggie', name: 'Masala Maggie', section: 'Food Menu', category: 'Maggie', price: 60, available: true},
  {id: 'veg-maggie', name: 'Veg Maggie', section: 'Food Menu', category: 'Maggie', price: 70, available: true},
  {id: 'peri-peri-maggie', name: 'Peri Peri Maggie', section: 'Food Menu', category: 'Maggie', price: 90, available: true},
  {id: 'cheese-maggie', name: 'Cheese Maggie', section: 'Food Menu', category: 'Maggie', price: 110, available: true},
  {id: 'noodles', name: 'Noodles', section: 'Food Menu', category: 'Maggie', price: 120, available: true},
  {id: 'spring-roll', name: 'Spring Roll', section: 'Food Menu', category: 'Maggie', price: 120, available: true},
  {id: 'honey-chilli-potato', name: 'Honey Chilli Potato', section: 'Food Menu', category: 'Maggie', price: 180, available: true},

  // PASTA
  {id: 'red-sauce-pasta', name: 'Red Sauce Pasta', section: 'Food Menu', category: 'Pasta', price: 160, available: true},
  {id: 'white-sauce-pasta', name: 'White Sauce Pasta', section: 'Food Menu', category: 'Pasta', price: 180, available: true},
  {id: 'pink-sauce-pasta', name: 'Pink Sauce Pasta', section: 'Food Menu', category: 'Pasta', price: 200, available: true},

  // PIZZA
  {id: 'margherita-pizza', name: 'Margherita Pizza', section: 'Food Menu', category: 'Pizza', price: 140, available: true},
  {id: 'onion-pizza', name: 'Onion Pizza', section: 'Food Menu', category: 'Pizza', price: 150, available: true},
  {id: 'capsicum-pizza', name: 'Capsicum Pizza', section: 'Food Menu', category: 'Pizza', price: 150, available: true},
  {id: 'otc-pizza', name: 'OTC Pizza', section: 'Food Menu', category: 'Pizza', price: 180, available: true},
  {id: 'corn-pizza', name: 'Corn Pizza', section: 'Food Menu', category: 'Pizza', price: 180, available: true},
  {id: 'paneer-pizza', name: 'Paneer Pizza', section: 'Food Menu', category: 'Pizza', price: 210, available: true},

  // MOMOS
  {id: 'steam-momos', name: 'Steam Momos', section: 'Food Menu', category: 'Momos', price: 100, available: true},
  {id: 'fried-momos', name: 'Fried Momos', section: 'Food Menu', category: 'Momos', price: 120, available: true},
  {id: 'kurkure-momos', name: 'Kurkure Momos', section: 'Food Menu', category: 'Momos', price: 150, available: true},

  // PAKODE
  {id: 'aloo-pakode', name: 'Aloo Pakode', section: 'Food Menu', category: 'Pakode', price: 60, available: true},
  {id: 'onion-pakode', name: 'Onion Pakode', section: 'Food Menu', category: 'Pakode', price: 60, available: true},
  {id: 'paneer-pakode', name: 'Paneer Pakode', section: 'Food Menu', category: 'Pakode', price: 130, available: true},

  // HOT SIP OFFS
  {id: 'normal-tea', name: 'Normal Tea', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 30, available: true},
  {id: 'ginger-tea', name: 'Ginger Tea', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 40, available: true},
  {id: 'hot-coffee', name: 'Hot Coffee', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 50, available: true},
  {id: 'ginger-lemon-tea', name: 'Ginger Lemon Tea', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 70, available: true},
  {id: 'hot-chocolate', name: 'Hot Chocolate', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 120, available: true},
  {id: 'chocolate-bomber', name: 'Chocolate Bomber', section: 'Cafe Menu', category: 'Hot Sip Offs', price: 130, available: true},

  // COLD SIP OFFS
  {
    id: 'cold-coffee-without-ice-cream',
    name: 'Cold Coffee without Ice Cream',
    section: 'Cafe Menu',
    category: 'Cold Sip Offs',
    price: 50,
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
    variants: [
      {label: 'S', price: 70},
      {label: 'M', price: 90},
      {label: 'L', price: 110},
    ],
    available: true,
  },
  {id: 'brownie-feast', name: 'Brownie Feast', section: 'Cafe Menu', category: 'Cold Sip Offs', price: 150, available: true},
  {id: 'classic-lemonade', name: 'Classic Lemonade', section: 'Cafe Menu', category: 'Cold Sip Offs', price: 100, available: true},

  // MOJITO SPECIAL
  {id: 'virgin-mojito', name: 'Virgin Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, available: true},
  {id: 'strawberry-mojito', name: 'Strawberry Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, available: true},
  {id: 'watermelon-mojito', name: 'Watermelon Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, available: true},
  {id: 'black-current-mojito', name: 'Black Current Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, available: true},
  {id: 'blueberry-mojito', name: 'Blueberry Mojito', section: 'Cafe Menu', category: 'Mojito Special', price: 130, available: true},
  {id: 'blue-lagoon', name: 'Blue Lagoon', section: 'Cafe Menu', category: 'Mojito Special', price: 130, available: true},

  // ICE TEA SPECIAL
  {id: 'ice-tea', name: 'Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 120, available: true},
  {id: 'peach-ice-tea', name: 'Peach Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 120, available: true},
  {id: 'black-current-ice-tea', name: 'Black Current Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 130, available: true},
  {id: 'watermelon-ice-tea', name: 'Watermelon Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 130, available: true},
  {id: 'red-bull-ice-tea', name: 'Red Bull Ice Tea', section: 'Cafe Menu', category: 'Ice Tea Special', price: 250, available: true},
];
