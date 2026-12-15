import { useState } from 'react';

import {
  AnimatedView,
  AppScrollView,
  FocusAwareStatusBar,
  ScreenHeader,
} from '@/components/layout';
import { AppPressable, AppText, AppView } from '@/components/ui';
import { haptics } from '@/services/native/haptics';
import { useLocalSearchParams, useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';
import { cn } from '@/utils/cn';

type LegalDoc = 'terms' | 'privacy';

interface LegalSection {
  heading: string;
  body: string;
}

const TERMS_SECTIONS: readonly LegalSection[] = [
  {
    heading: '1. Eligibility & Account',
    body: 'You must be 18 years or older to use Ryno. You are responsible for keeping your mobile number and account details accurate and secure.',
  },
  {
    heading: '2. Booking & Upfront Fares',
    body: 'Ryno connects you with independent delivery partners for intra-city goods transport. Estimated fares are shown upfront before you confirm a booking. Additional charges may apply for extra stops, waiting time, or route changes requested after pickup.',
  },
  {
    heading: '3. Packaging & Restricted Items',
    body: 'You are responsible for securely packaging all items before pickup. Hazardous materials, illegal goods, firearms, perishable items without proper containment, and high-value cash or bullion are strictly prohibited.',
  },
  {
    heading: '4. Cancellations & Refunds',
    body: 'You may cancel a booking before pickup. Once a delivery partner has been assigned or arrived at the pickup location, a cancellation fee may apply. Eligible refunds are credited back to your original payment method or Ryno Wallet.',
  },
  {
    heading: '5. Liability & Support',
    body: 'Delivery partners handle parcels with care, and you can track every trip live in the app. If an issue occurs during transit, contact Ryno Support from the Help section within 24 hours of delivery.',
  },
];

const PRIVACY_SECTIONS: readonly LegalSection[] = [
  {
    heading: '1. Information We Collect',
    body: 'We collect your name, mobile number, saved addresses, pickup and drop-off locations, and trip history to provide and improve Ryno delivery services.',
  },
  {
    heading: '2. Location & Live Tracking',
    body: 'Location access is used to detect your pickup address accurately, calculate route distance and fares, and show live delivery progress while your order is active.',
  },
  {
    heading: '3. How We Share Information',
    body: 'Your pickup/drop details, contact name, and phone number are shared only with the assigned delivery partner for completing your order, and with payment or messaging providers strictly as needed to operate the service.',
  },
  {
    heading: '4. Data Security & Retention',
    body: 'We protect your personal data using encrypted connections and secure storage. We retain trip and billing records only as long as required for support, safety, and legal compliance.',
  },
  {
    heading: '5. Your Controls',
    body: 'You can update your profile and saved addresses anytime in the Account section, manage location permissions in your device settings, or schedule account deletion directly from Account → Settings → Delete account (as well as through Ryno Support).',
  },
];

export function LegalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ doc?: string }>();
  const initialDoc: LegalDoc = params.doc === 'privacy' ? 'privacy' : 'terms';
  const [activeDoc, setActiveDoc] = useState<LegalDoc>(initialDoc);

  const sections = activeDoc === 'privacy' ? PRIVACY_SECTIONS : TERMS_SECTIONS;
  const title = activeDoc === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions';

  return (
    <AppView className="flex-1 bg-background">
      <FocusAwareStatusBar />
      <ScreenHeader title={title} onBack={() => router.back()} className="px-6" />

      <AppView className="px-6 pb-3">
        <AppView row className="items-stretch rounded-full bg-surface-muted p-1">
          {(
            [
              { id: 'terms', label: 'Terms & Conditions' },
              { id: 'privacy', label: 'Privacy Policy' },
            ] as const
          ).map((tab) => {
            const selected = activeDoc === tab.id;
            return (
              <AppPressable
                key={tab.id}
                onPress={() => {
                  if (selected) return;
                  haptics.tap();
                  setActiveDoc(tab.id);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                className={cn(
                  'flex-1 items-center justify-center rounded-full px-3 py-2',
                  selected && 'bg-surface',
                )}
              >
                <AppText
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  className={cn(
                    'text-center text-label-sm font-semibold',
                    selected ? 'text-foreground' : 'text-muted',
                  )}
                >
                  {tab.label}
                </AppText>
              </AppPressable>
            );
          })}
        </AppView>
      </AppView>

      <AppScrollView contentContainerClassName="px-6 pb-safe-offset-8 pt-2">
        <AnimatedView key={activeDoc} entering={enterFromBelow(0)} className="gap-5">
          <AppText className="text-label-xs font-medium text-muted">
            Effective for Ryno intra-city logistics services
          </AppText>

          {sections.map((section) => (
            <AppView key={section.heading} className="gap-1.5">
              <AppText className="text-label-md font-bold text-foreground">
                {section.heading}
              </AppText>
              <AppText className="text-paragraph-sm text-foreground-secondary">
                {section.body}
              </AppText>
            </AppView>
          ))}
        </AnimatedView>
      </AppScrollView>
    </AppView>
  );
}
