import { Actor, log } from 'apify';

const SOURCES = {
  OR: { url: 'https://data.oregon.gov/resource/esjy-u4fc.json', page: 'https://data.oregon.gov/d/esjy-u4fc', dateField: 'registry_date' },
  CO: { url: 'https://data.colorado.gov/resource/4ykn-tg5h.json', page: 'https://data.colorado.gov/d/4ykn-tg5h', dateField: 'entityformdate' },
  CT: { url: 'https://data.ct.gov/resource/n7gp-d28j.json', page: 'https://data.ct.gov/d/n7gp-d28j', dateField: 'date_registration' },
};
const PAGE = 1000;
const up = (s) => (s ?? '').toString().trim().toUpperCase();
const soqlStr = (s) => "'" + s.replace(/'/g, "''") + "'";

function mapRow(st, r, withNames) {
  if (st === 'CO') return { state: 'CO', registryId: r.entityid, businessName: r.entityname, entityType: r.entitytype, status: r.entitystatus, registrationDate: r.entityformdate?.slice(0, 10), address: [r.principaladdress1, r.principaladdress2].filter(Boolean).join(' '), city: r.principalcity, zip: r.principalzipcode, ...(withNames ? { agentName: [r.agentfirstname, r.agentlastname].filter(Boolean).join(' ') || r.agentorganizationname } : {}) };
  if (st === 'CT') return { state: 'CT', registryId: r.accountnumber, businessName: r.name, entityType: r.business_type, status: r.status, registrationDate: r.date_registration?.slice(0, 10), address: r.billingstreet, city: r.billingcity, zip: r.billingpostalcode, naicsCode: r.naics_code, businessEmail: r.business_email_address };
  return null;
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const states = (input.states?.length ? input.states : ['OR', 'CO', 'CT']).map(up).filter((s) => SOURCES[s]);
const sinceDays = input.sinceDays ?? 30;
const cities = (input.cities ?? []).map(up).filter(Boolean);
const zips = (input.zipPrefixes ?? []).map((z) => z.trim()).filter(Boolean);
const etype = up(input.entityTypeContains);
const withNames = !!input.includePersonNames;
const maxResults = input.maxResults ?? 1000;
const since = new Date(Date.now() - sinceDays * 864e5).toISOString().slice(0, 10);
let pushed = 0;

for (const st of states) {
  if (pushed >= maxResults) break;
  const src = SOURCES[st];
  // Oregon's dataset already contains only the previous calendar month, so no date filter is applied there.
  const where = st === 'OR' ? ['1=1'] : [src.dateField + " >= '" + since + "T00:00:00'"];
  const cityField = { OR: 'city', CO: 'principalcity', CT: 'billingcity' }[st];
  if (cities.length) where.push('upper(' + cityField + ') in (' + cities.map(soqlStr).join(',') + ')');
  const typeField = { OR: 'entity_type', CO: 'entitytype', CT: 'business_type' }[st];
  if (etype) where.push('upper(' + typeField + ') like ' + soqlStr('%' + etype + '%'));
  if (st === 'OR') where.push("associated_name_type = 'PRINCIPAL PLACE OF BUSINESS'");
  let offset = 0;
  const seen = new Set();
  while (pushed < maxResults) {
    const qs = new URLSearchParams({ $where: where.join(' AND '), $order: src.dateField + ' DESC, :id', $limit: String(PAGE), $offset: String(offset) });
    const res = await fetch(src.url + '?' + qs);
    if (!res.ok) { log.warning(st + ' request failed ' + res.status + ': ' + (await res.text()).slice(0, 200)); break; }
    const rows = await res.json();
    if (!rows.length) break;
    let namesByReg = {};
    if (st === 'OR' && withNames) {
      const ids = [...new Set(rows.map((r) => r.registry_number))];
      const q2 = new URLSearchParams({ $where: "associated_name_type in ('REGISTRANT','AUTHORIZED REPRESENTATIVE','REGISTERED AGENT') AND registry_number in (" + ids.map(soqlStr).join(',') + ')', $limit: '5000' });
      const r2 = await fetch(src.url + '?' + q2);
      if (r2.ok) for (const n of await r2.json()) { const nm = [n.first_name, n.last_name].filter(Boolean).join(' ') || n.entity_of_record_name; if (nm) (namesByReg[n.registry_number] ??= new Set()).add(n.associated_name_type + ': ' + nm); }
    }
    const items = [];
    for (const r of rows) {
      const item = st === 'OR'
        ? { state: 'OR', registryId: r.registry_number, businessName: r.business_name, entityType: r.entity_type, registrationDate: r.registry_date?.slice(0, 10), address: [r.address_, r.address_continued].filter(Boolean).join(' '), city: r.city, zip: r.zip_code, ...(withNames ? { people: [...(namesByReg[r.registry_number] ?? [])] } : {}) }
        : mapRow(st, r, withNames);
      if (!item?.businessName) continue;
      const key = st + item.registryId;
      if (seen.has(key)) continue;
      seen.add(key);
      if (zips.length && !zips.some((z) => (item.zip ?? '').startsWith(z))) continue;
      item.sourceUrl = src.page;
      items.push(item);
      if (pushed + items.length >= maxResults) break;
    }
    if (items.length) {
      await Actor.pushData(items, 'result');
      pushed += items.length;
    }
    if (rows.length < PAGE) break;
    offset += PAGE;
  }
  log.info(st + ' done, total pushed ' + pushed);
}
log.info('Finished. Results: ' + pushed);
await Actor.exit();
