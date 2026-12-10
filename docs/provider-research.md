# Ride Provider Integration Research & Compliance Notes

RideWise integrates with **Uber**, **Ola**, and **Rapido** strictly through authorized APIs, official deep links, and documented partner mechanisms.

## Policy & Technical Constraints

1. **No Unauthorized Scraping:** RideWise never scrapes consumer apps, reverse-engineers private mobile endpoints, or bypasses anti-bot protections.
2. **Default Safe Mode (`LINK_ONLY`):** Unless authorized partner credentials are configured and verified, adapters operate in `LINK_ONLY` mode (or explicitly labeled `MOCK`/`DEMO` mode when `ENABLE_DEMO_QUOTES=true` in development/demo environments).
3. **Never Fabricate Live Prices:** Demo prices are always tagged `isDemo: true`, `quoteSource: "DEMO"`, and visibly badged `DEMO` across web and Android clients.

## Provider Matrix (Initial Architecture)

| Provider | Official Fare API Status | Deep Link / Web Booking Behavior | Supported Categories |
| --- | --- | --- | --- |
| **Uber** | Requires authorized Uber Rider/Partner API access (`UBER_CLIENT_ID`, `UBER_SERVER_TOKEN`) | Universal link `https://m.uber.com/ul/` supports `pickup[latitude]`, `pickup[longitude]`, `dropoff[latitude]`, `dropoff[longitude]` | `bike`, `auto`, `mini`, `sedan`, `suv` |
| **Ola** | Requires authorized Ola Corporate/Partner API approval (`OLA_APP_TOKEN`, `OLA_API_KEY`) | Deep link (`olacabs://app/launch`) and official web booking fallback (`https://book.olacabs.com/`); pickup/drop parameter support depends on partner/deep-link specification | `bike`, `auto`, `mini`, `sedan`, `suv` |
| **Rapido** | No public self-serve fare estimate API; requires B2B partner onboarding (`RAPIDO_API_KEY`) | Android package launch (`com.rapido.passenger`) / Play Store & official web fallback (`https://www.rapido.bike/`) | `bike`, `auto`, `mini` |

*Note: External provider API approvals must be tracked separately before enabling `LIVE_API` in production.*
