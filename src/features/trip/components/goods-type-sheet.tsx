import { useState } from 'react';

import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppView, Button, type IconName } from '@/components/ui';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { kvStorage } from '@/services/storage';

export interface GoodsType {
  category: string;
  label: string;
  labelKey: TranslationKey;
  icon: IconName;
}

export const GOODS_TYPES: readonly GoodsType[] = [
  {
    category: 'BUILDING_MATERIALS',
    label: 'Building materials',
    labelKey: 'trip.goods.BUILDING_MATERIALS',
    icon: 'box.truck.fill',
  },
  {
    category: 'FURNITURE',
    label: 'Furniture & home items',
    labelKey: 'trip.goods.FURNITURE',
    icon: 'house.fill',
  },
  {
    category: 'ELECTRONICS',
    label: 'Electronics & appliances',
    labelKey: 'trip.goods.ELECTRONICS',
    icon: 'iphone',
  },
  {
    category: 'FMCG',
    label: 'Groceries & FMCG',
    labelKey: 'trip.goods.FMCG',
    icon: 'storefront.fill',
  },
  {
    category: 'FOOD',
    label: 'Food & homemade items',
    labelKey: 'trip.goods.FOOD',
    icon: 'heart.fill',
  },
  {
    category: 'DOCUMENTS',
    label: 'Documents & small parcels',
    labelKey: 'trip.goods.DOCUMENTS',
    icon: 'envelope.fill',
  },
  {
    category: 'TEXTILES',
    label: 'Clothes & textiles',
    labelKey: 'trip.goods.TEXTILES',
    icon: 'tag.fill',
  },
  {
    category: 'PERSONAL',
    label: 'Gifts & personal items',
    labelKey: 'trip.goods.PERSONAL',
    icon: 'gift.fill',
  },
  {
    category: 'OTHER',
    label: 'Something else',
    labelKey: 'trip.goods.OTHER',
    icon: 'shippingbox.fill',
  },
];

const LAST_GOODS_KEY = STORAGE_KEYS.LAST_GOODS_CATEGORY;

export function loadLastGoodsType(): GoodsType | null {
  const category = kvStorage.getString(LAST_GOODS_KEY);
  return GOODS_TYPES.find((goods) => goods.category === category) ?? null;
}

export function saveLastGoodsType(goods: GoodsType): void {
  kvStorage.setString(LAST_GOODS_KEY, goods.category);
}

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
  const { t } = useTranslation();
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
      title={t('trip.goodsTitle')}
      footer={
        <Button
          label={t('common.confirm')}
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
            label={t(goods.labelKey)}
            icon={goods.icon}
            selected={picked?.category === goods.category}
            onPress={() => setPicked(goods)}
          />
        ))}
      </AppView>
    </BookingSheet>
  );
}
