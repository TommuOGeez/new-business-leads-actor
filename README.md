# New Business Registrations Leads (Oregon, Colorado, Connecticut)

Get **fresh new-business filings** straight from official state open-data portals. Every new LLC, corporation and assumed business name is a business that needs a website, Google Business Profile, signage, merch, insurance, bookkeeping, payroll and banking. This Actor turns the state registries into a clean, filterable lead list.

## Why this Actor
- **Official, public-domain government data.** Pulled through each state's Socrata open-data API. No website scraping, no proxies, no login.
- **Fast and cheap.** Thousands of filings in seconds.
- **Filter** by state, city, ZIP prefix, registration window and entity type.
- **Privacy-first default.** Individual names are excluded unless you turn on `includePersonNames`.
- Connecticut records include NAICS industry code and the business email published in the registry, when present.

## Sources
| State | Dataset | License |
|---|---|---|
| Oregon | [New Businesses Registered Last Month](https://data.oregon.gov/d/esjy-u4fc) | Public Domain U.S. Government |
| Colorado | [Business Entities in Colorado](https://data.colorado.gov/d/4ykn-tg5h) | Public Domain |
| Connecticut | [Connecticut Business Registry - Business Master](https://data.ct.gov/d/n7gp-d28j) | Public Domain |

Oregon publishes a rolling previous-calendar-month file, refreshed monthly. Colorado and Connecticut refresh daily.

## Input example
```json
{ "states": ["OR"], "sinceDays": 60, "zipPrefixes": ["974"], "entityTypeContains": "LLC", "maxResults": 500 }
```

## Output example
```json
{ "state": "CO", "registryId": "20261234567", "businessName": "EXAMPLE ROOFING LLC", "entityType": "DLLC", "status": "Good Standing", "registrationDate": "2026-12-22", "address": "123 Main St", "city": "Denver", "zip": "80202", "sourceUrl": "https://data.colorado.gov/d/4ykn-tg5h" }
```
(Example values are illustrative.)

## Use cases
Web designers and local-SEO agencies, sign shops and custom merch printers, insurance agents, accountants and bookkeepers, payroll and POS providers, B2B sales teams, market researchers tracking new-business formation.

## Pricing
Pay per result. See the Pricing tab.

## Lawful use
You are responsible for how you use the data: follow CAN-SPAM for email, the TCPA and Do-Not-Call rules for calls and texts, and applicable state law. Data is provided as published by each state, without warranty.
