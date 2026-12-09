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
    // A place picked on the address list page: show its details form straight away.
    map.picker.mode === 'confirm' && map.step === 'details' && !map.startedInSearch,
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
    pinOffset,
    cameraPadding,
    userPoint,
    cameraRef,
    handleMapReady,
    markUserMoved,
    hasUserMoved,
    location,
    handleSearchSelect,
    handleUseCurrentLocation,
    frameLine,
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
  // The sheet's live top (from the screen bottom), set on the UI thread every frame it moves.
  // The map keeps one fixed padding (framed above the pill) and the map and pin slide up by half
  // of how far the sheet has risen, so the pin stays centred in the visible map. A transform
  // only: the map never re-reports its centre, so the spot and address don't change.
  const { theme } = useUniwind();
  const tetherColor = theme === 'dark' ? THEME_PALETTE.mapTetherDark : THEME_PALETTE.mapTether;
  const collapsedTop = map.insets.bottom + PILL_HEIGHT + 16;
  const sheetTop = useSharedValue(collapsedTop);
  const mapShiftStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(0, (collapsedTop - sheetTop.get()) / 2) }],
  }));

  // Opened on the address list: list, pin and details are steps of one sheet that shrinks and
  // grows between them (SearchFlowSheet).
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
      // Centre on the place itself: the details sheet is tall, so framing it together with the
      // blue dot would leave the pin under the sheet.
      frameLine(place.region, null, 500);
      reopenSheet();
    },
    onPickOnMap: map.showPin,
    onBack: map.goBack,
  });

  const isPinOffSavedSpot =
    hasUserMoved &&
    map.step === 'details' &&
    map.picker.mode !== 'edit' &&
    !map.isAtCommittedRegion(center);
  const pinPoint = hasUserMoved ? center : (map.committedRegion ?? center);
  const showsPinAddress = map.step === 'pin' || isPinOffSavedSpot;
  const pinAddress = usePinAddress(showsPinAddress ? center : null, isMoving);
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

  // Typing in the details step of the one-sheet flow lifts the sheet over the keyboard; the
  // form scrolls within what is left of the screen.
  const detailsScrollMax =
    map.startedInSearch && keyboardHeight > 0
      ? windowHeight - keyboardHeight - map.insets.top - map.insets.bottom - 180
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
        name: detailsForm.editName,
        onChangeName: detailsForm.setEditName,
        address: detailsForm.editAddress,
        onChangeAddress: detailsForm.setEditAddress,
        isSaving: detailsForm.isUpdating,
        onSave: () => detailsForm.handleSaveEdit(center),
      }}
      detailsForm={{
        showHouseNumber: map.isPickup && map.stopIndex === undefined,
        houseNumber: detailsForm.houseNumber,
        onChangeHouseNumber: detailsForm.setHouseNumber,
        instruction: detailsForm.instruction,
        onChangeInstruction: detailsForm.setInstruction,
        contactForm: detailsForm.contactForm,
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
              // Tapping one of the map's own places (a shop, mall, station) moves the pin onto it.
              onPlaceTap={
                isSearchStep
                  ? undefined
                  : (place) => {
                      haptics.tap();
                      void cameraRef.current?.setCameraPosition({
                        coordinates: place.coordinates,
                        duration: 400,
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
                paddingLeft={cameraPadding.left}
                paddingRight={cameraPadding.right}
                calloutSide={pinOffset.x > 110 ? 'right' : pinOffset.x < -110 ? 'left' : 'center'}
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
                onSelect={handleSearchSelect}
                onFocusChange={setIsSearchFocused}
                // The open sheet hides the results; tapping the bar collapses it and brings them back.
                hideResults={!isSheetCollapsed && !isSearchFocused}
              />
              {isSearchFocused ? null : (
                <LocateMeButton
                  onPress={handleUseCurrentLocation}
                  isLocating={location.isLocating}
                  labelled={map.isPickup && map.stopIndex === undefined}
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
              title: showsPinAddress ? pinTitle : map.slot.label || PINNED_FALLBACK_LABEL,
              subtitle:
                map.step !== 'pin'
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
