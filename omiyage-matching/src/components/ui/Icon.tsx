"use client";

import {
  Users,
  Users2,
  Briefcase,
  Home,
  Handshake,
  Heart,
  HeartHandshake,
  UserPlus,
  PlaneLanding,
  PlaneTakeoff,
  Camera,
  Gift,
  PartyPopper,
  HandHeart,
  Luggage,
  TrainFront,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Users,
  Users2,
  Briefcase,
  Home,
  Handshake,
  Heart,
  HeartHandshake,
  UserPlus,
  PlaneLanding,
  PlaneTakeoff,
  Camera,
  Gift,
  PartyPopper,
  HandHeart,
  Luggage,
  TrainFront,
};

/** 型定義側で文字列として持っているアイコン名を Lucide のコンポーネントに解決する。 */
export function Icon({ name, className }: { name: string; className?: string }) {
  const Component = ICONS[name] ?? Gift;
  return <Component className={className} aria-hidden />;
}
