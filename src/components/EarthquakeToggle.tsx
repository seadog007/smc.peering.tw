import { motion } from 'motion/react';
import { Activity } from 'lucide-react';

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface EarthquakeToggleProps {
  showEarthquakes: boolean;
  setShowEarthquakes: (show: boolean) => void;
  t: (key: string) => string;
}

/** Turns the earthquake layer on and off; styled like the cable filter above it. */
export default function EarthquakeToggle({
  showEarthquakes,
  setShowEarthquakes,
  t,
}: EarthquakeToggleProps) {
  const label = t(showEarthquakes ? 'earthquakes.hide' : 'earthquakes.show');

  return (
    <div className="relative flex rounded-full bg-black/10 p-1 shadow-lg backdrop-blur-md select-none">
      <div
        className="pointer-events-none absolute inset-0 rounded-full bg-white/10"
        style={{
          maskImage:
            'radial-gradient(circle at top, black 0%, transparent 60%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 rounded-full border-[0.5px] border-white/20"
        style={{
          maskImage:
            'radial-gradient(circle at top, black 0%, rgba(0,0,0,.5) 60%)',
        }}
      />
      <Tooltip useTouch>
        <TooltipTrigger asChild>
          <motion.button
            type="button"
            className="relative flex size-10 items-center justify-center rounded-full"
            onClick={() => setShowEarthquakes(!showEarthquakes)}
            aria-pressed={showEarthquakes}
            aria-label={label}
            whileHover={{
              scale: 1.05,
            }}
            whileTap={{
              scale: 0.95,
            }}
          >
            <Activity className="size-6" />
            {showEarthquakes && (
              <div className="absolute inset-0 rounded-full bg-white/10 shadow-sm shadow-black/5">
                <div
                  className="pointer-events-none absolute inset-0 rounded-full bg-white/10"
                  style={{
                    maskImage:
                      'radial-gradient(circle at top, black 0%, transparent 60%)',
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-0 rounded-full border-[0.5px] border-white/20"
                  style={{
                    maskImage:
                      'radial-gradient(circle at top, black 0%, transparent 80%)',
                  }}
                />
              </div>
            )}
          </motion.button>
        </TooltipTrigger>
        <TooltipContent side="right">
          <p>{label}</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
