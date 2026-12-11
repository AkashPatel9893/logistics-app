import { useEffect, useState } from 'react';
import { useUniwind } from 'uniwind';

import { THEME_PALETTE } from '@/theme';
import { useAnimatedStyle, useSharedValue } from '@/theme/motion';
import { haptics } from '@/services/native/haptics';
import { useWindowDimensions } from '@/services/native/native';
import { AnimatedView, FocusAwareStatusBar } from '@/components/layout';
import { AppMapCamera, AppMapView, UserLocationMarker } from '@/components/media';
import { AppPressable, AppView } from '@/components/ui';

import { DeliveryPin } from '../components/delivery-pin';
import { DraggableSheet } from '../components/draggable-sheet';
import { LocateMeButton } from '../components/locate-me-button';
import { MapPickerSheetBody } from '../components/map-picker-sheet-body';
import { MapSearchBar } from '../components/map-search-bar';
import { SearchFlowSheet } from '../components/search-flow-sheet';
import { useMapListSheet } from '../hooks/use-map-list-sheet';
import { useMapLocationDetailsForm } from '../hooks/use-map-location-details-form';
import { useMapPinFraming } from '../hooks/use-map-pin-framing';
import { useDetailsPill } from '../hooks/use-details-pill';
import { useMapSheetSearchFocus } from '../hooks/use-map-sheet-search-focus';
import { usePinAddress } from '../hooks/use-pin-address';
import { PINNED_FALLBACK_LABEL, useSelectLocationMap } from '../hooks/use-select-location-map';
import { resolveSheetCopy } from '../map-sheet-copy';

export function SelectLocationMapScreen() {
  const map = useSelectLocationMap();
  const detailsForm = useMapLocationDetailsForm({
    picker: map.picker,
    kind: map.kind,
    isPickup: map.isPickup,
    stopIndex: map.stopIndex,
    stopKind: map.stopKind,
    slot: map.slot,
    draft: map.draft,
    isRegionCommitted: map.isRegionCommitted,
    saveLocation: map.saveLocation,
    returnTo: map.returnTo,
  });
  // Picked from the search list: the details sheet over a dim backdrop, with no map.
  const isDetailsOnly =
    map.picker.mode === 'confirm' && Boolean(map.picker.noMap) && map.step === 'details';
  const {
    isSheetCollapsed,
    setIsSheetCollapsed,
    isSearchFocused,
    setIsSearchFocused,
    isTypingInSheet,
    keyboardHeight,
    searchInputRef,
    requestSearchFocus,
    handleSheetCollapsed,
    reopenSheet,
  } = useMapSheetSearchFocus(
    // Open expanded straight away when confirming a picked place or editing a saved address.
    (map.picker.mode === 'confirm' || map.picker.mode === 'edit') &&
      map.step === 'details' &&
      !map.startedInSearch,
    !map.startedInSearch && !isDetailsOnly,
  );
  // The map is always framed above the pill: the pin is centred over the pill and slides up
  // with the sheet by transform (see mapShiftStyle), so the map padding never changes.
  const PILL_HEIGHT = 64;
  const {
    initialRegion,
    zoom,
    center,
    setCenter,
    isMoving,
    setIsMoving,
    cameraPadding,
    userPoint,
    cameraRef,
    handleMapReady,
    markUserMoved,
    hasUserMoved,
    location,
    handleSearchSelect,
    handleUseCurrentLocation,
    centerOn,
  } = useMapPinFraming({
    picker: map.picker,
    isPickup: map.isPickup,
    stopKind: map.stopKind,
    dropRegion: map.draft.dropRegion,
    step: map.step,
    sheetHeight: isDetailsOnly ? map.sheetHeight : PILL_HEIGHT,
    topInset: map.insets.top,
    bottomInset: map.insets.bottom,
    onAddressResolved: map.markRegionCommitted,
    onSaveLocation: map.saveLocation,
    onPickupLocated: detailsForm.fillOwnContact,
    frameOnOpen: !map.startedInSearch,
  });
  const { theme } = useUniwind();
  const tetherColor = theme === 'dark' ? THEME_PALETTE.mapTetherDark : THEME_PALETTE.mapTether;
  const collapsedTop = map.insets.bottom + PILL_HEIGHT + 16;
  const sheetTop = useSharedValue(collapsedTop);
  const mapShiftStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(0, (collapsedTop - sheetTop.get()) / 2) }],
  }));

  const isSearchStep = map.step === 'search';
  const detailsPill = useDetailsPill(map.step, isSearchFocused, searchInputRef);
  const { height: windowHeight } = useWindowDimensions();
  const listHeight = Math.round(windowHeight * 0.8);
  const listSheet = useMapListSheet({
    startedInSearch: map.startedInSearch,
    step: map.step,
    isPickup: map.isPickup,
    stopIndex: map.stopIndex,
    returnTo: map.returnTo,
    onPicked: (place) => {
      map.pick(place.region, place.addressId);
      detailsForm.refillFromSlot(place.addressId);
      // Centre directly on the picked place in the visible map area above the sheet.
      centerOn(place.region, 500);
      reopenSheet();
    },
    onPickOnMap: map.showPin,
    onBack: map.goBack,
  });

  const [hasSearchedInEdit, setHasSearchedInEdit] = useState(false);
  const isEditing = map.picker.mode === 'edit';
  const isPinOffSavedSpot =
    hasUserMoved && map.step === 'details' && !isEditing && !map.isAtCommittedRegion(center);
  const pinPoint = hasUserMoved ? center : (map.committedRegion ?? center);
  const showsPinAddress = map.step === 'pin' || isPinOffSavedSpot || (isEditing && hasUserMoved);
  const pinAddress = usePinAddress(showsPinAddress ? center : null, isMoving);
  const { setEditAddress } = detailsForm;
  const resolvedEditAddress = isEditing && hasUserMoved ? pinAddress.place?.address : undefined;
  useEffect(() => {
    if (resolvedEditAddress) setEditAddress(resolvedEditAddress);
  }, [resolvedEditAddress, setEditAddress]);
  const pinTitle = pinAddress.isLooking
    ? 'Finding address…'
    : pinAddress.place?.label || pinAddress.place?.address || PINNED_FALLBACK_LABEL;

  const pinPillProps = {
    title: pinTitle,
    isBusy: pinAddress.isLooking || isMoving,
    isConfirming: map.isConfirming,
    onConfirm: () =>
      void map.confirmPin(center).then((isConfirmed) => {
        if (isConfirmed) reopenSheet();
      }),
  };

  const placeLabel = isPinOffSavedSpot ? pinTitle : map.slot.label;
  const placeAddress = isPinOffSavedSpot
    ? pinAddress.place?.address || 'Move the map to adjust the pin'
    : map.slot.address;

  const handleCollapsedChange = (next: boolean) => {
    if (next) {
      setIsSheetCollapsed(true);
    } else if (map.step === 'pin') {
      void map.confirmPin(center).then((isConfirmed) => {
        if (isConfirmed) reopenSheet();
      });
    } else {
      reopenSheet();
    }
  };

  const { pinLabel, searchPlaceholder, expandedHeader } = resolveSheetCopy(
    map.step,
    map.picker.mode,
    map.isPickup,
    map.stopIndex,
  );

  const detailsScrollMax =
    map.startedInSearch && keyboardHeight > 0
      ? Math.max(150, windowHeight - keyboardHeight - map.insets.top - map.insets.bottom - 180)
      : undefined;
  const sheetBody = (
    <MapPickerSheetBody
      step={map.step}
      mode={map.picker.mode}
      kind={map.kind}
      bottomInset={map.insets.bottom}
      scrollMaxHeight={detailsScrollMax}
      pin={{
        hasPermission: location.hasPermission,
        isConfirming: map.isConfirming,
        onConfirm: () => map.confirmPin(center),
        address: pinAddress.place,
        isFindingAddress: pinAddress.isLooking,
      }}
      place={{
        label: placeLabel,
        address: placeAddress,
        onChangeLocation: map.goBack,
      }}
      editForm={{
        ...detailsForm.editFormFields,
        onSave: () => detailsForm.handleSaveEdit(center, hasUserMoved || hasSearchedInEdit),
      }}
      detailsForm={{
        showHouseNumber: true,
        houseNumber: detailsForm.houseNumber,
        onChangeHouseNumber: detailsForm.setHouseNumber,
        instruction: detailsForm.instruction,
        onChangeInstruction: detailsForm.setInstruction,
        contactForm: detailsForm.contactForm,
        savedContacts: detailsForm.savedContacts,
        ownPhone: detailsForm.ownPhone,
        ownName: detailsForm.ownName,
        hasSavedAddress: Boolean(detailsForm.savedAddress),
        saveAs: detailsForm.saveAs,
        onChangeSaveAs: detailsForm.setSaveAs,
        takenLabels: detailsForm.takenLabels,
        customName: detailsForm.customName,
        onChangeCustomName: detailsForm.setCustomName,
        isSaving: detailsForm.isSaving,
        onSave: () => detailsForm.handleSaveDetails(pinPoint),
      }}
    />
  );

  return (
    <AppView className="flex-1 bg-grouped">
      <FocusAwareStatusBar />

      {isDetailsOnly ? (
        <AppPressable
          onPress={map.goBack}
          pressScale={1}
          accessibilityRole="button"
          accessibilityLabel="Go back to search"
          className="absolute inset-0 bg-black/40"
        />
      ) : (
        <>
          <AnimatedView pointerEvents="box-none" style={mapShiftStyle} className="absolute inset-0">
            <AppMapView
              className="absolute inset-0"
              compass={false}
              zoomAroundCenter
              onMapClick={
                isSearchStep
                  ? undefined
                  : ({ coordinates }) => {
                      haptics.tap();
                      markUserMoved();
                      void cameraRef.current?.setCameraPosition({ coordinates, duration: 350 });
                    }
              }
              onPlaceTap={
                isSearchStep
                  ? undefined
                  : (place) => {
                      haptics.tap();
                      markUserMoved();
                      void cameraRef.current?.setCameraPosition({
                        coordinates: place.coordinates,
                        duration: 350,
                      });
                    }
              }
              onDidFinishLoadingMap={handleMapReady}
              contentInset={cameraPadding}
              onMoveStart={() => setIsMoving(true)}
              onUserGesture={markUserMoved}
              tether={
                userPoint && !isSearchStep
                  ? { from: userPoint, to: center, color: tetherColor }
                  : null
              }
              onRegionDidChange={(event) => {
                const [longitude, latitude] = event.nativeEvent.center;
                setIsMoving(false);
                // Same spot (e.g. after a zoom): keep it, so no new address lookup starts.
                if (latitude === center.latitude && longitude === center.longitude) return;
                setCenter({ latitude, longitude });
              }}
            >
              <AppMapCamera
                ref={cameraRef}
                initialViewState={{
                  center: [initialRegion.longitude, initialRegion.latitude],
                  zoom,
                  padding: cameraPadding,
                }}
              />
              <UserLocationMarker point={userPoint} />
            </AppMapView>

            {isSearchStep ? null : (
              <DeliveryPin
                isMoving={isMoving}
                paddingTop={cameraPadding.top}
                paddingBottom={cameraPadding.bottom}
                label={map.step === 'pin' ? undefined : pinLabel}
                kind={map.isPickup ? 'pickup' : 'drop'}
              />
            )}
          </AnimatedView>

          {isTypingInSheet || isSearchStep ? null : (
            <>
              <MapSearchBar
                onBack={map.goBack}
                placeholder={searchPlaceholder}
                inputRef={searchInputRef}
                onRequestFocus={
                  isSheetCollapsed || map.startedInSearch ? undefined : requestSearchFocus
                }
                topInset={map.insets.top}
                near={center}
                onSelect={(point, place) => {
                  if (isEditing) {
                    setHasSearchedInEdit(true);
                    detailsForm.setEditAddress(place.address || place.label);
                  }
                  void handleSearchSelect(point, place);
                }}
                onFocusChange={setIsSearchFocused}
                // The open sheet hides the results; tapping the bar collapses it and brings them back.
                hideResults={!isSheetCollapsed && !isSearchFocused}
              />
              {isSearchFocused ? null : (
                <LocateMeButton
                  onPress={handleUseCurrentLocation}
                  isLocating={location.isLocating}
                  bottomOffset={isSheetCollapsed ? map.insets.bottom + 64 + 24 : map.sheetHeight}
                  animatedBottom={sheetTop}
                />
              )}
            </>
          )}
        </>
      )}

      {map.startedInSearch ? (
        <SearchFlowSheet
          step={map.step}
          markerKind={map.isPickup ? 'pickup' : 'drop'}
          listHeight={listHeight}
          bottomInset={map.insets.bottom}
          detailsCollapsed={detailsPill.isPill}
          onExpandDetails={detailsPill.expand}
          keyboardHeight={keyboardHeight}
          topValue={sheetTop}
          list={{
            state: listSheet.state,
            dropPlaceholder: listSheet.dropPlaceholder,
            onBack: map.goBack,
          }}
          pin={pinPillProps}
          details={{
            title: placeLabel || PINNED_FALLBACK_LABEL,
            subtitle: placeAddress,
            body: sheetBody,
          }}
          onShowPin={listSheet.state.openOnMap}
          onShowList={map.goBack}
        />
      ) : (
        <DraggableSheet
          onDismiss={map.goBack}
          onHeightChange={map.setSheetHeight}
          markerKind={map.isPickup ? 'pickup' : 'drop'}
          topValue={sheetTop}
          collapsed={isDetailsOnly ? false : isSheetCollapsed}
          onCollapsedChange={isDetailsOnly ? undefined : handleCollapsedChange}
          onCollapseEnd={handleSheetCollapsed}
          hidden={!isDetailsOnly && isSheetCollapsed && keyboardHeight > 0}
          header={{
            collapsed: {
              title: isEditing
                ? detailsForm.editFormFields.name || PINNED_FALLBACK_LABEL
                : showsPinAddress
                  ? pinTitle
                  : map.slot.label || PINNED_FALLBACK_LABEL,
              subtitle: isEditing
                ? 'Tap to edit details'
                : map.step !== 'pin'
                  ? 'Tap to add details'
                  : map.isConfirming
                    ? 'Checking this spot…'
                    : 'Tap to confirm this spot',
            },
            // The details sheet's header names the place itself (no separate address card below).
            expanded:
              map.step === 'details' && map.picker.mode !== 'edit'
                ? { title: placeLabel || PINNED_FALLBACK_LABEL, subtitle: placeAddress }
                : expandedHeader,
          }}
        >
          {sheetBody}
        </DraggableSheet>
      )}
    </AppView>
  );
}
