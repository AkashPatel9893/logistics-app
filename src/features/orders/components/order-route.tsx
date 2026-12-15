import { PinGlyph } from '@/components/media/map-pin';
import { AppPressable, AppText, AppView, Icon, StatusTag } from '@/components/ui';
import { openExternalUrl } from '@/services/native/native';
import type { Order } from '@/types/api-models';
import type { GeoPoint } from '@/utils/geo';
import { cn } from '@/utils/cn';

type StopKind = 'pickup' | 'stop' | 'drop';

interface RouteStop {
  kind: StopKind;
  number?: number;
  who: string;
  place: string;
  note: string | null;
  location: GeoPoint | null;
}

/** A plain Google Maps link: opens the Maps app (or the website) at the spot. No key, no charge. */
function openInGoogleMaps(point: GeoPoint) {
  openExternalUrl(
    `https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`,
    'Google Maps could not be opened on this phone.',
  );
}

function contactLine(contact: { name: string; phone: string } | null | undefined): string {
  return contact ? [contact.name, contact.phone].filter(Boolean).join(' · ') : '';
}

function routeStops(order: Order): RouteStop[] {
  const middle = order.stops.length > 1 ? order.stops.slice(0, -1) : [];
  return [
    {
      kind: 'pickup',
      who: contactLine(order.pickup.contact),
      place: order.pickup.label,
      note: order.pickup.instruction ?? null,
      location: order.pickup.location,
    },
    ...middle.map((stop) => ({
      kind: 'stop' as const,
      number: stop.number,
      who: contactLine({ name: stop.contactName, phone: stop.contactPhone }),
      place: stop.label,
      note: stop.instruction,
      location: stop.location ?? null,
    })),
    {
      kind: 'drop',
      who: contactLine(order.drop.contact),
      place: order.drop.label,
      note: order.drop.instruction ?? null,
      location: order.drop.location,
    },
  ];
}

function StopBadge({ kind, number }: { kind: StopKind; number?: number }) {
  if (kind === 'stop') {
    return (
      <AppView center className="size-5 rounded-full bg-brand">
        <AppText
          maxFontSizeMultiplier={1.1}
          className="text-label-xs font-bold text-brand-foreground"
        >
          {number}
        </AppText>
      </AppView>
    );
  }
  return (
    <AppView center className="size-5">
      <PinGlyph kind={kind === 'pickup' ? 'pickup' : 'drop'} size={18} />
    </AppView>
  );
}

export interface OrderRouteProps {
  order: Order;
  compact?: boolean;
  collapseStops?: boolean;
}

export function OrderRoute({ order, compact = false, collapseStops = false }: OrderRouteProps) {
  const allStops = routeStops(order);
  const middleCount = allStops.length - 2;
  const stops = collapseStops ? [allStops[0], allStops[allStops.length - 1]] : allStops;
  return (
    <AppView>
      {stops.map((stop, index) => {
        const isLast = index === stops.length - 1;
        return (
          <AppView key={`${stop.kind}:${index}`} className="flex-row items-stretch">
            <AppView className="mr-3 w-5 items-center">
              <StopBadge kind={stop.kind} number={stop.number} />
              {isLast ? null : <AppView className="my-1 w-0.5 flex-1 rounded-full bg-border" />}
            </AppView>
            <AppView className={cn('flex-1 flex-row items-start', isLast ? '' : 'pb-3.5')}>
              <AppView className="flex-1">
                <AppText
                  numberOfLines={compact ? 1 : 2}
                  className="text-paragraph-sm font-bold text-foreground"
                >
                  {stop.place || (stop.kind === 'pickup' ? 'Pickup' : 'Drop')}
                </AppText>
                {stop.who ? (
                  <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
                    {stop.who}
                  </AppText>
                ) : null}
                {stop.note && !compact ? (
                  <AppText className="mt-0.5 text-paragraph-xs italic text-muted">
                    “{stop.note}”
                  </AppText>
                ) : null}
                {collapseStops && index === 0 && middleCount > 0 ? (
                  <StatusTag
                    label={`${middleCount} ${middleCount === 1 ? 'stop' : 'stops'}`}
                    tone="brand"
                    className="mt-2"
                  />
                ) : null}
              </AppView>
              {stop.location && !compact ? (
                <AppPressable
                  onPress={() => stop.location && openInGoogleMaps(stop.location)}
                  pressScale={0.92}
                  accessibilityRole="link"
                  accessibilityLabel={`Open ${
                    stop.kind === 'pickup'
                      ? 'pickup'
                      : stop.kind === 'stop'
                        ? `stop ${stop.number ?? ''}`.trim()
                        : 'drop'
                  } in Google Maps`}
                  hitSlop={8}
                  className="ml-2 size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted active:bg-border"
                >
                  <Icon name="map-pin" size={15} tone="foreground" />
                </AppPressable>
              ) : null}
            </AppView>
          </AppView>
        );
      })}
    </AppView>
  );
}
