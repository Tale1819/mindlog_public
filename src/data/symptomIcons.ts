import {
  Activity, AlertCircle, Angry, BatteryLow, Brain,
  CircleHelp, Cloud, CloudRain, Droplets, Frown,
  Heart, HeartCrack, HeartPulse, Moon, MoonStar,
  ShieldAlert, Wind, Zap,
  type LucideIcon,
} from 'lucide-react'

const iconMap: Record<string, LucideIcon> = {
  depressed: CloudRain,
  anxiety: Activity,
  low_motivation: BatteryLow,
  panic: AlertCircle,
  brain_fog: Cloud,
  irritability: Zap,
  crying: Droplets,
  poor_focus: Brain,
  fatigue: BatteryLow,
  self_harm_urge: HeartCrack,
  suicidal_thoughts: ShieldAlert,
  emptiness: Heart,
  insomnia: Moon,
  oversleeping: MoonStar,
  nightmares: CloudRain,
  palpitations: HeartPulse,
  chest_tightness: Wind,
  trembling: Activity,
  restlessness: Zap,
  self_blame: Frown,
  mood_swings: Heart,
  anger: Angry,
}

export function getSymptomIcon(id: string): LucideIcon {
  return iconMap[id] ?? CircleHelp
}
