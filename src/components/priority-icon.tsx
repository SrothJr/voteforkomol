import { BriefcaseBusiness, Droplets, GraduationCap, HandHeart, HeartHandshake, HeartPulse, Megaphone, Route, ShieldCheck, Trophy, UsersRound, Wheat, type LucideIcon } from "lucide-react";
import type { PriorityIcon } from "@/content/manifesto";

export const priorityIcons: Record<PriorityIcon, LucideIcon> = {
  roads: Route, clean: ShieldCheck, education: GraduationCap, health: HeartPulse, youth: BriefcaseBusiness,
  farmers: Wheat, women: UsersRound, society: HandHeart, environment: Droplets, poor: HeartHandshake,
  sports: Trophy, accountability: Megaphone,
};
