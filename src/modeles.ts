// Modèles partagés entre le catalogue, le panier et les avis.
// Ils décrivent les données échangées sans dépendre des composants d'interface.
export type Visual =
  | "grill"
  | "yassa"
  | "thieb"
  | "mafe"
  | "plantain"
  | "pastel"
  | "wings"
  | "fries"
  | "rice"
  | "bucket"
  | "drink";

export type OptionChoice = {
  id: string;
  name: string;
  priceDelta: number;
};

export type OptionGroup = {
  id: string;
  name: string;
  required: boolean;
  choices: OptionChoice[];
};

export type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  pricePickup?: number;
  priceOnsite?: number;
  image?: string;
  visual: Visual;
  ingredients: string[];
  allergens: string[];
  popular: boolean;
  badge?: string;
  options: OptionGroup[];
};

export type Category = {
  id: string;
  name: string;
};

export type SelectedOption = {
  groupId: string;
  choiceId: string;
};

export type CartLine = {
  lineId: string;
  productId: string;
  quantity: number;
  options: SelectedOption[];
};

export type Review = {
  id: string;
  author: string;
  text: string;
  source: string;
  date: string;
  rating?: number;
};
