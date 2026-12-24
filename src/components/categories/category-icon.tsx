import {
  Award,
  Banknote,
  Briefcase,
  Car,
  Coffee,
  Coins,
  CreditCard,
  Ellipsis,
  Film,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PiggyBank,
  Plane,
  PlusCircle,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Store,
  Tag,
  TrendingUp,
  Users,
  Utensils,
  Vault,
  Wallet,
  Wrench,
  Zap,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  // Wallet icons
  banknote: Banknote,
  landmark: Landmark,
  smartphone: Smartphone,
  wallet: Wallet,
  "credit-card": CreditCard,
  "piggy-bank": PiggyBank,
  coins: Coins,
  vault: Vault,

  // Category icons
  utensils: Utensils,
  coffee: Coffee,
  car: Car,
  "shopping-bag": ShoppingBag,
  "shopping-cart": ShoppingCart,
  zap: Zap,
  home: Home,
  film: Film,
  "gamepad-2": Gamepad2,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  plane: Plane,
  "heart-handshake": HeartHandshake,
  users: Users,
  shirt: Shirt,
  wrench: Wrench,
  briefcase: Briefcase,
  award: Award,
  laptop: Laptop,
  "trending-up": TrendingUp,
  gift: Gift,
  store: Store,
  tag: Tag,
  ellipsis: Ellipsis,
  "plus-circle": PlusCircle,
};

export interface FinanceIconProps extends LucideProps {
  name: string;
}

export function FinanceIcon({
  name,
  strokeWidth = 1.75,
  ...props
}: FinanceIconProps) {
  const Icon = ICON_MAP[name] ?? Tag;
  return <Icon strokeWidth={strokeWidth} {...props} />;
}
