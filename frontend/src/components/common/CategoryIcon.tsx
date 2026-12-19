import React from 'react';
import {
  Sparkles,
  Zap,
  Droplets,
  Wind,
  Hammer,
  Wrench,
  Paintbrush,
  BookOpen,
  ChefHat,
  Scissors,
  Flame,
  PartyPopper,
  Briefcase,
} from 'lucide-react';

interface CategoryIconProps {
  name?: string;
  className?: string;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  Zap,
  Droplets,
  Wind,
  Hammer,
  Wrench,
  Paintbrush,
  BookOpen,
  ChefHat,
  Scissors,
  Flame,
  PartyPopper,
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({ name = 'Wrench', className = 'h-6 w-6' }) => {
  const Icon = ICON_MAP[name] || Briefcase;
  return <Icon className={className} />;
};
