import { useThemeColors } from '@/theme/use-theme-color';

import { Circle, Path, Rect, Svg } from '@/components/media/app-svg';

export interface ArtworkProps {
  width: number;
  height: number;
}

const STROKE_WIDTH = 2.1;

function useMonochromePalette() {
  const [line, mutedLine, tint] = useThemeColors(['icon', 'subtle', 'border-strong']);
  return { line, mutedLine, tint };
}

export function OrdersArtwork({ width, height }: ArtworkProps) {
  const { line, mutedLine, tint } = useMonochromePalette();

  return (
    <Svg width={width} height={height} viewBox="0 0 160 132">
      <Path d="M16 112 L144 112" stroke={mutedLine} strokeWidth={1.8} strokeLinecap="round" />

      <Path
        d="M18 96 L18 72 L36 52 L54 52 L54 96"
        fill={tint}
        fillOpacity={0.18}
        stroke={line}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
      />
      <Path
        d="M28 74 L46 74 L46 60 L37 60 L28 74 Z"
        fill="none"
        stroke={line}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Rect
        x={54}
        y={46}
        width={42}
        height={50}
        rx={5}
        fill={tint}
        fillOpacity={0.12}
        stroke={line}
        strokeWidth={STROKE_WIDTH}
      />
      <Path d="M16 96 L98 96" stroke={line} strokeWidth={STROKE_WIDTH} strokeLinecap="round" />

      <Circle
        cx={34}
        cy={100}
        r={8.5}
        fill={tint}
        fillOpacity={0.22}
        stroke={line}
        strokeWidth={STROKE_WIDTH}
      />
      <Circle cx={34} cy={100} r={3} fill="none" stroke={mutedLine} strokeWidth={1.6} />
      <Circle
        cx={80}
        cy={100}
        r={8.5}
        fill={tint}
        fillOpacity={0.22}
        stroke={line}
        strokeWidth={STROKE_WIDTH}
      />
      <Circle cx={80} cy={100} r={3} fill="none" stroke={mutedLine} strokeWidth={1.6} />

      <Rect
        x={106}
        y={78}
        width={30}
        height={28}
        rx={4}
        fill={tint}
        fillOpacity={0.18}
        stroke={line}
        strokeWidth={STROKE_WIDTH}
      />
      <Path
        d="M117 78 L117 89 L121 86 L125 89 L125 78"
        fill="none"
        stroke={line}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />

      <Path
        d="M121 70 C128 56 105 56 104 42"
        fill="none"
        stroke={mutedLine}
        strokeWidth={1.8}
        strokeDasharray="3.5 3.5"
        strokeLinecap="round"
      />
      <Path
        d="M102 18 C95.5 18 90.5 23 90.5 29.5 C90.5 38 102 48 102 48 C102 48 113.5 38 113.5 29.5 C113.5 23 108.5 18 102 18 Z"
        fill={tint}
        fillOpacity={0.2}
        stroke={line}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
      />
      <Circle cx={102} cy={29.5} r={4} fill="none" stroke={line} strokeWidth={1.8} />
    </Svg>
  );
}

export function AddressesArtwork({ width, height }: ArtworkProps) {
  const { line, mutedLine, tint } = useMonochromePalette();

  return (
    <Svg width={width} height={height} viewBox="0 0 160 132">
      <Path d="M16 112 L144 112" stroke={mutedLine} strokeWidth={1.8} strokeLinecap="round" />

      <Path
        d="M26 70 L54 60 L54 102 L26 110 Z"
        fill="none"
        stroke={line}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
      />
      <Path
        d="M54 60 L106 70 L106 110 L54 102 Z"
        fill={tint}
        fillOpacity={0.2}
        stroke={line}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
      />
      <Path
        d="M106 70 L134 60 L134 102 L106 110 Z"
        fill="none"
        stroke={line}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
      />

      <Path
        d="M36 90 C54 81 68 93 86 87 C101 82 115 89 124 81"
        fill="none"
        stroke={mutedLine}
        strokeWidth={1.8}
        strokeDasharray="3.5 3.5"
        strokeLinecap="round"
      />

      <Path
        d="M35 81 L41 75.5 L47 81 L47 89 L35 89 Z"
        fill="none"
        stroke={mutedLine}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />

      <Path
        d="M80 22 C68.5 22 59.5 31 59.5 42 C59.5 57.5 80 75 80 75 C80 75 100.5 57.5 100.5 42 C100.5 31 91.5 22 80 22 Z"
        fill={tint}
        fillOpacity={0.22}
        stroke={line}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
      />
      <Path
        d="M80 48.5 C80 48.5 72 43 72 37.5 C72 34.8 74.2 33 76.6 33 C78.2 33 79.4 33.9 80 35.1 C80.6 33.9 81.8 33 83.4 33 C85.8 33 88 34.8 88 37.5 C88 43 80 48.5 80 48.5 Z"
        fill="none"
        stroke={line}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />

      <Circle cx={44} cy={38} r={2.2} fill={mutedLine} />
      <Path
        d="M122 44 L122 50 M119 47 L125 47"
        stroke={mutedLine}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export { WalletArtwork, OffersArtwork, SearchArtwork } from './empty-state-artworks-extra';
