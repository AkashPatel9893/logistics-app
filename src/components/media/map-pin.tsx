import { AppView } from '@/components/ui/app-view';

import { Circle, Path, Rect, Svg, SvgText } from './app-svg';

export type CalloutPlacement = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

const PIN_SIZE = 24;
const STOP_BOX_W = 54;
const STOP_BOX_H = 54;
const LABELED_H = 92;
const LABELED_CY = 46;
const PILL_H = 22;
const PILL_RX = 6.5;
const MAX_LABEL_CHARS = 18;

function truncateLabel(text: string): string {
  const clean = text.trim();
  if (clean.length <= MAX_LABEL_CHARS) return clean;
  return `${clean.slice(0, MAX_LABEL_CHARS - 1).trimEnd()}…`;
}

function renderSpeechBubble(
  cx: number,
  cy: number,
  pillW: number,
  label: string,
  placement: CalloutPlacement,
) {
  const isLeft = placement === 'top-left' || placement === 'bottom-left';
  const isTop = placement === 'top-left' || placement === 'top-right';
  const gapX = 7;
  const gapY = 12;

  const pillX = isLeft ? cx - pillW - gapX : cx + gapX;
  const pillY = isTop ? cy - PILL_H - gapY : cy + gapY;

  const tipX = isLeft ? cx - 6 : cx + 6;
  const tipY = isTop ? cy - 6 : cy + 6;

  let tailPath: string;
  if (placement === 'top-left') {
    tailPath = `M${pillX + pillW - 13} ${pillY + PILL_H - 1} L${pillX + pillW - 3} ${pillY + PILL_H - 9} L${tipX} ${tipY} Z`;
  } else if (placement === 'top-right') {
    tailPath = `M${pillX + 13} ${pillY + PILL_H - 1} L${pillX + 3} ${pillY + PILL_H - 9} L${tipX} ${tipY} Z`;
  } else if (placement === 'bottom-left') {
    tailPath = `M${pillX + pillW - 13} ${pillY + 1} L${pillX + pillW - 3} ${pillY + 9} L${tipX} ${tipY} Z`;
  } else {
    tailPath = `M${pillX + 13} ${pillY + 1} L${pillX + 3} ${pillY + 9} L${tipX} ${tipY} Z`;
  }

  return (
    <>
      <Rect
        x={pillX}
        y={pillY + 1.5}
        width={pillW}
        height={PILL_H}
        rx={PILL_RX}
        fill="#000000"
        fillOpacity={0.14}
      />
      <Path d={tailPath} fill="#000000" fillOpacity={0.1} transform="translate(0, 1.5)" />
      <Rect x={pillX} y={pillY} width={pillW} height={PILL_H} rx={PILL_RX} fill="#FFFFFF" />
      <Path d={tailPath} fill="#FFFFFF" />
      <SvgText
        x={pillX + pillW / 2}
        y={pillY + 14.8}
        textAnchor="middle"
        fontFamily="PlusJakartaSans_600SemiBold"
        fontSize={11.5}
        fill="#18181B"
      >
        {label}
      </SvgText>
    </>
  );
}

/**
 * The pickup (green dot) / drop (brand orange square) marker drawn on the map, without a label.
 * Lists and address rows use it too, so the same stop looks the same everywhere.
 */
export function PinGlyph({
  kind,
  size = PIN_SIZE,
  color,
}: {
  kind: 'pickup' | 'drop';
  size?: number;
  color?: string;
}) {
  const fill = color ?? (kind === 'pickup' ? PICKUP_PIN_COLOR : DROP_PIN_COLOR);
  return (
    <AppView
      collapsable={false}
      accessible={false}
      style={{ width: size + 2, height: size + 2 }}
      className="items-center justify-center"
    >
      <Svg width={size} height={size} viewBox="0 0 26 26">
        {kind === 'pickup' ? (
          <>
            <Circle cx={13} cy={13.5} r={11.5} fill="#000000" fillOpacity={0.16} />
            <Circle cx={13} cy={13} r={10.5} fill="#FFFFFF" />
            <Circle cx={13} cy={13} r={8} fill={fill} />
            <Circle cx={13} cy={13} r={3.2} fill="#FFFFFF" />
          </>
        ) : (
          <>
            <Rect x={2.5} y={3} width={21} height={21} rx={5} fill="#000000" fillOpacity={0.16} />
            <Rect x={3} y={3} width={20} height={20} rx={4.5} fill="#FFFFFF" />
            <Rect x={5.25} y={5.25} width={15.5} height={15.5} rx={3} fill={fill} />
            <Rect x={10} y={10} width={6} height={6} rx={1.2} fill="#FFFFFF" />
          </>
        )}
      </Svg>
    </AppView>
  );
}

export function MapPin({
  color,
  arrow,
  label,
  placement = 'top-left',
}: {
  color: string;
  arrow: 'up' | 'down';
  label?: string;
  placement?: CalloutPlacement;
}) {
  const shortLabel = label ? truncateLabel(label) : '';

  if (!shortLabel) {
    return <PinGlyph kind={arrow === 'up' ? 'pickup' : 'drop'} color={color} />;
  }

  const pillW = Math.min(152, Math.max(46, Math.ceil(shortLabel.length * 7.6 + 18)));
  const boxW = (pillW + 10) * 2;
  const cx = boxW / 2;

  return (
    <AppView collapsable={false} accessible={false} style={{ width: boxW, height: LABELED_H }}>
      <Svg width={boxW} height={LABELED_H} viewBox={`0 0 ${boxW} ${LABELED_H}`}>
        {renderSpeechBubble(cx, LABELED_CY, pillW, shortLabel, placement)}

        {arrow === 'up' ? (
          <>
            <Circle cx={cx} cy={LABELED_CY + 0.5} r={10} fill="#000000" fillOpacity={0.16} />
            <Circle cx={cx} cy={LABELED_CY} r={9} fill="#FFFFFF" />
            <Circle cx={cx} cy={LABELED_CY} r={6.8} fill={color} />
            <Circle cx={cx} cy={LABELED_CY} r={2.8} fill="#FFFFFF" />
          </>
        ) : (
          <>
            <Rect
              x={cx - 9}
              y={LABELED_CY - 8.5}
              width={18}
              height={18}
              rx={4.5}
              fill="#000000"
              fillOpacity={0.16}
            />
            <Rect x={cx - 8.5} y={LABELED_CY - 8.5} width={17} height={17} rx={4} fill="#FFFFFF" />
            <Rect x={cx - 6.5} y={LABELED_CY - 6.5} width={13} height={13} rx={2.5} fill={color} />
            <Rect x={cx - 2.5} y={LABELED_CY - 2.5} width={5} height={5} rx={1} fill="#FFFFFF" />
          </>
        )}
      </Svg>
    </AppView>
  );
}

export function StopPin({
  number,
  color = DROP_PIN_COLOR,
  placement = 'top-right',
}: {
  number: number;
  color?: string;
  placement?: CalloutPlacement;
}) {
  const cx = STOP_BOX_W / 2;
  const cy = STOP_BOX_H / 2;
  const badgeSize = 18;
  const isLeft = placement === 'top-left' || placement === 'bottom-left';
  const isTop = placement === 'top-left' || placement === 'top-right';
  const bx = isLeft ? cx - badgeSize - 4 : cx + 4;
  const by = isTop ? cy - badgeSize - 4 : cy + 4;

  return (
    <AppView
      collapsable={false}
      accessible={false}
      style={{ width: STOP_BOX_W, height: STOP_BOX_H }}
    >
      <Svg width={STOP_BOX_W} height={STOP_BOX_H} viewBox={`0 0 ${STOP_BOX_W} ${STOP_BOX_H}`}>
        <Rect
          x={bx}
          y={by + 1.5}
          width={badgeSize}
          height={badgeSize}
          rx={3}
          fill="#000000"
          fillOpacity={0.16}
        />
        <Rect
          x={bx}
          y={by}
          width={badgeSize}
          height={badgeSize}
          rx={3}
          fill="#FFFFFF"
          stroke="#E5E5E5"
          strokeWidth={0.8}
        />
        <SvgText
          x={bx + badgeSize / 2}
          y={by + 12.8}
          textAnchor="middle"
          fontFamily="PlusJakartaSans_600SemiBold"
          fontSize={11}
          fill="#18181B"
        >
          {String(number)}
        </SvgText>
        <Circle cx={cx} cy={cy + 0.5} r={6} fill="#000000" fillOpacity={0.16} />
        <Circle cx={cx} cy={cy} r={5.2} fill="#FFFFFF" />
        <Circle cx={cx} cy={cy} r={3.6} fill="#FFFFFF" stroke={color} strokeWidth={2.2} />
      </Svg>
    </AppView>
  );
}

export const PICKUP_PIN_COLOR = '#16A34A';
export const DROP_PIN_COLOR = '#FF5A1F';
