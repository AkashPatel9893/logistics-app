import { useState } from 'react';

import { BookingSheet, SheetOption } from '@/components/booking-sheet';
import { AppView, Button, type IconName } from '@/components/ui';
import { kvStorage } from '@/lib/storage';

export interface GoodsType {
  category: string;
  label: string;
  icon: IconName;
}

export const GOODS_TYPES: readonly GoodsType[] = [
  { category: 'BUILDING_MATERIALS', label: 'Building materials', icon: 'box.truck.fill' },
  { category: 'FURNITURE', label: 'Furniture & home items', icon: 'house.fill' },
  { category: 'ELECTRONICS', label: 'Electronics & appliances', icon: 'iphone' },
  { category: 'FMCG', label: 'Groceries & FMCG', icon: 'storefront.fill' },
  { category: 'FOOD', label: 'Food & homemade items', icon: 'heart.fill' },
  { category: 'DOCUMENTS', label: 'Documents & small parcels', icon: 'envelope.fill' },
  { category: 'TEXTILES', label: 'Clothes & textiles', icon: 'tag.fill' },
  { category: 'PERSONAL', label: 'Gifts & personal items', icon: 'gift.fill' },
  { category: 'OTHER', label: 'Something else', icon: 'shippingbox.fill' },
];

const LAST_GOODS_KEY = 'last_goods_category';

/** The goods type picked on this phone last time, so the next booking starts with it. */
export function loadLastGoodsType(): GoodsType | null {
  const category = kvStorage.getString(LAST_GOODS_KEY);
  return GOODS_TYPES.find((goods) => goods.category === category) ?? null;
}

export function saveLastGoodsType(goods: GoodsType): void {
  kvStorage.setString(LAST_GOODS_KEY, goods.category);
}

/** Signing out forgets it, so the next account on this phone starts fresh. */
export function clearLastGoodsType(): void {
  kvStorage.delete(LAST_GOODS_KEY);
}

export interface GoodsTypeSheetProps {
  visible: boolean;
  value: GoodsType | null;
  onConfirm: (goods: GoodsType) => void;
  onClose: () => void;
}

export function GoodsTypeSheet({ visible, value, onConfirm, onClose }: GoodsTypeSheetProps) {
  const [picked, setPicked] = useState<GoodsType | null>(value);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setPicked(value);
  }

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      size="full"
      title="Select goods type"
      footer={
        <Button
          label="Confirm"
          className="h-14"
          disabled={!picked}
          onPress={() => {
            if (!picked) return;
            onConfirm(picked);
            onClose();
          }}
        />
      }
    >
      <AppView className="gap-2">
        {GOODS_TYPES.map((goods) => (
          <SheetOption
            key={goods.category}
            label={goods.label}
            icon={goods.icon}
            selected={picked?.category === goods.category}
            onPress={() => setPicked(goods)}
          />
        ))}
      </AppView>
    </BookingSheet>
  );
}
