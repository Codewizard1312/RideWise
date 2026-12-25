import type {
  BookingMode,
  BookingRedirectResponse,
  CapabilityIntegrationStatus,
  JourneyContext,
  ProviderCapability,
  ProviderId,
} from '@ridewise/shared-types';

export interface ProviderBookingUiAction {
  primaryLabel: string;
  secondaryLabel?: string;
  helperText: string;
  badgeLabel: string;
  supportsDirectTransfer: boolean;
}

const DEFAULT_STATUS_BY_PROVIDER: Record<ProviderId, CapabilityIntegrationStatus> = {
  uber: 'FULL_JOURNEY_TRANSFER',
  ola: 'PARTNER_APPROVAL_REQUIRED',
  rapido: 'PARTNER_APPROVAL_REQUIRED',
};

export function getProviderUiActions(
  provider: ProviderId,
  capability?: ProviderCapability | null,
): ProviderBookingUiAction {
  const status =
    capability?.integrationStatus ?? DEFAULT_STATUS_BY_PROVIDER[provider];

  if (status === 'FULL_JOURNEY_TRANSFER') {
    return {
      primaryLabel: 'Book Selected Ride',
      secondaryLabel: 'View All Rides',
      helperText:
        capability?.limitations ??
        'Transfers pickup and destination coordinates and addresses automatically.',
      badgeLabel: 'AUTO JOURNEY TRANSFER',
      supportsDirectTransfer: true,
    };
  }

  if (status === 'PARTIAL_JOURNEY_TRANSFER') {
    return {
      primaryLabel: 'Continue to Provider',
      helperText:
        capability?.limitations ??
        'Transfers partial route details. Confirm remaining location fields in provider app.',
      badgeLabel: 'PARTIAL TRANSFER',
      supportsDirectTransfer: true,
    };
  }

  return {
    primaryLabel: `Open ${
      provider === 'uber' ? 'Uber' : provider === 'ola' ? 'Ola' : 'Rapido'
    }`,
    helperText:
      capability?.limitations ??
      'Automatic journey transfer requires official partner API approval. Use Copy Journey Details and paste inside the app.',
    badgeLabel:
      status === 'PARTNER_APPROVAL_REQUIRED'
        ? 'MANUAL ENTRY / PARTNER API'
        : 'LINK ONLY',
    supportsDirectTransfer: false,
  };
}

export function formatJourneyDetailsText(journey: Pick<
  JourneyContext,
  | 'pickupName'
  | 'pickupFullAddress'
  | 'destinationName'
  | 'destinationFullAddress'
  | 'distanceKm'
  | 'durationMinutes'
>): string {
  return [
    `Pickup: ${journey.pickupName} (${journey.pickupFullAddress})`,
    `Destination: ${journey.destinationName} (${journey.destinationFullAddress})`,
    `Route estimate: ${journey.distanceKm.toFixed(1)} km (~${Math.round(journey.durationMinutes)} min)`,
  ].join('\n');
}

export function isAndroidBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

export function launchProviderFromWeb(redirect: BookingRedirectResponse): {
  launchedUrl: string;
  popupBlocked: boolean;
} {
  const android = isAndroidBrowser();
  const targetUrl =
    android && redirect.links.appDeepLink
      ? redirect.links.appDeepLink
      : redirect.links.webBookingUrl || redirect.bookingUrl;

  if (typeof window === 'undefined') {
    return { launchedUrl: targetUrl, popupBlocked: false };
  }

  if (android && redirect.links.appDeepLink) {
    // Trigger official app scheme / link without losing page state; user can fall back cleanly on page
    window.location.assign(redirect.links.appDeepLink);
    return { launchedUrl: targetUrl, popupBlocked: false };
  }

  const popup = window.open(targetUrl, '_blank', 'noopener,noreferrer');
  return {
    launchedUrl: targetUrl,
    popupBlocked: popup === null,
  };
}

export function getSuggestedBookingMode(
  mode: BookingMode | undefined,
): BookingMode {
  return mode === 'selected_vehicle' ? 'selected_vehicle' : 'view_all';
}
