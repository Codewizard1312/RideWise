# RideWise Provider Integration & Journey Transfer Report

Verified & updated: **2026-12-25**

## Root Cause of Earlier Generic Redirection

Previously, clicking **Book Now** routed through a generic `ProviderAdapter.generate_booking_link()` interface where:
- `OlaAdapter` returned static `https://book.olacabs.com/` and `olacabs://app/launch` without checking partner `OLA_APP_TOKEN` (`utm_source`) eligibility.
- `RapidoAdapter` returned static `https://www.rapido.bike/` and `rapido://`.
- `UberAdapter` built a single `action=setPickup` URL without Mode A (`view_all`) vs Mode B (`selected_vehicle` with optional `product_id`), without `pickup[nickname]` / `dropoff[nickname]`, and without capability negotiation in the UI.
- Web & Android stored only last comparison state without a centralized `JourneyContext`, strict provider host allowlist validation, or a **Copy Journey Details** fallback when providers require partner approval.

## Provider Compatibility Matrix

| Capability | Uber | Ola | Rapido |
| --- | --- | --- | --- |
| **Integration Status** | `FULL_JOURNEY_TRANSFER` | `PARTNER_APPROVAL_REQUIRED` *(default)* / `FULL_JOURNEY_TRANSFER` *(when `OLA_APP_TOKEN` is set)* | `PARTNER_APPROVAL_REQUIRED` (`LINK_ONLY` behavior) |
| **Pickup Prefill Support** | Yes (`pickup[latitude]`, `pickup[longitude]`, `pickup[nickname]`, `pickup[formatted_address]`) | Requires authorized `OLA_APP_TOKEN` (`utm_source` + `lat`/`lng`/`address`) | Requires commercial B2B partner API (no public URI prefill) |
| **Destination Prefill Support** | Yes (`dropoff[latitude]`, `dropoff[longitude]`, `dropoff[nickname]`, `dropoff[formatted_address]`) | Requires authorized `OLA_APP_TOKEN` (`utm_source` + `drop_lat`/`drop_lng`/`drop_address`) | Requires commercial B2B partner API (no public URI prefill) |
| **All-Vehicle View (Mode A)** | Supported & implemented (omits `product_id`) | Supported (`https://book.olacabs.com/` / `olacabs://app/launch`) | Unsupported via web; opens official Rapido Android app / website |
| **Selected Vehicle Selection (Mode B)** | Supported when `product_id` is provided | Supported when `OLA_APP_TOKEN` configured (`category` param) | Unsupported publicly (select Bike / Auto / Cab in Rapido app) |
| **Android App Integration** | `uber://?...` + `com.ubercab` Play Store & `m.uber.com` fallback | `olacabs://app/launch` + `com.olacabs.customer` Play Store & `book.olacabs.com` fallback | `rapido://` + `com.rapido.passenger` Play Store & `rapido.bike` fallback |
| **Web Booking Support** | `https://m.uber.com/ul/?action=setPickup...` | `https://book.olacabs.com/` | Marketing/corporate portal only (`https://www.rapido.bike/`) |
| **Live Fare Support** | Requires `UBER_SERVER_TOKEN` + `UBER_INTEGRATION_MODE=LIVE_API` | Requires `OLA_APP_TOKEN` + `OLA_API_KEY` + `OLA_INTEGRATION_MODE=LIVE_API` | Requires `RAPIDO_API_KEY` + `RAPIDO_INTEGRATION_MODE=LIVE_API` |
| **Partner Approval Required** | Mode A/B deep links work without private API approval; live fares require Uber API access | Mandatory `utm_source` / `X-APP-TOKEN` from `developers.olacabs.com` for both live quotes and prefilled deep links | Mandatory B2B/Corporate partnership from `https://www.rapido.bike/CorporatePartner` |
| **Current Verification Status** | **Implemented & verified via automated tests; awaiting physical Android device check with live Uber app** | **Implemented & verified (honest fallback default; partner-token flow unit-tested); requires partner token + device check** | **Implemented & verified (honest fallback + Copy Journey Details; no fabricated scheme); requires B2B partner approval** |

## Architecture Summary

1. **Centralized `JourneyContext`** (`packages/shared-types/src/booking.ts`, Web Zustand store `apps/web/src/store/search-store.ts`, Mobile Zustand store `apps/mobile/src/store/mobile-store.ts`): preserves `journeyId`, pickup/destination names, full addresses, coordinates, place IDs, route distance/duration, selected provider/category, `providerProductId`, `quoteId`, and `quoteExpiry` across page reloads and Android `AppState` resume.
2. **Provider Capability Registry** (`backend/app/providers/capabilities.py`, exposed at `GET /api/v1/providers/capabilities`): enforces that `FULL_JOURNEY_TRANSFER` is reported only when both pickup and destination prefill are verified and active.
3. **Independent Booking Adapters & Security Allowlists** (`backend/app/providers/booking_adapters.py`): implements `UberBookingAdapter`, `OlaBookingAdapter`, and `RapidoBookingAdapter` with host/scheme allowlisting (`validate_provider_url`) to prevent open-redirect vulnerabilities.
4. **Honest UI Adaptation**: Web (`ComparisonCard.tsx`, `/compare/[searchId]`, `/booking`) and Android (`compare/[searchId].tsx`, `ride-details.tsx`, `booking-redirect.tsx`) render **Book Selected Ride** + **View All Rides** for full-transfer providers, or **Open Provider** + **Copy Journey Details** when manual entry / partner authorization is required.
