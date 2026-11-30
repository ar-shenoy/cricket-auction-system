const { getSupabase, isDbEnabled } = require('./supabaseClient');
const { v4: uuidv4 } = require('uuid');
const DEFAULT_ORG_ID = 'org-default';

function orgFromRow(r) {
  if (!r) return null;
  const extra = r.data && typeof r.data === 'object' ? r.data : {};
  return {
    ...extra,
    id: r.id,
    name: r.name,
    slug: r.slug,
    plan: r.plan || 'free',
    planExpiresAt: r.plan_expires_at || null,
    razorpaySubId: r.razorpay_sub_id || null,
    status: r.status || 'active',
    accessUntil: r.access_until || null,
    notes: r.notes || '',
    seasonLabel: r.season_label || '',
    features: r.features || null,
    soldWebhookUrl: r.sold_webhook_url || '',
    whatsappEnabled: r.whatsapp_enabled !== false,
    whatsappWebhookUrl: r.whatsapp_webhook_url || '',
    whatsappCallMeBotKey: r.whatsapp_callmebot_key || '',
    whatsappPhones: r.whatsapp_phones || [],
    createdAt: r.created_at || null,
    createdBy: r.created_by || null,
    suspendedAt: r.suspended_at || null,
    suspendedReason: r.suspended_reason || null
  };
}

function orgToRow(o) {
  const known = new Set(['id','name','slug','plan','planExpiresAt','razorpaySubId','status','accessUntil','notes','seasonLabel','features','soldWebhookUrl','whatsappEnabled','whatsappWebhookUrl','whatsappCallMeBotKey','whatsappPhones','createdAt','createdBy','suspendedAt','suspendedReason']);
  const data = {};
  Object.keys(o || {}).forEach(k => { if (!known.has(k)) data[k] = o[k]; });
  return {
    id: o.id,
    name: o.name || 'Org',
    slug: o.slug || o.id,
    plan: o.plan || 'free',
    plan_expires_at: o.planExpiresAt || null,
    razorpay_sub_id: o.razorpaySubId || null,
    status: o.status || 'active',
    access_until: o.accessUntil || null,
    notes: o.notes || '',
    season_label: o.seasonLabel || '',
    features: o.features || null,
    sold_webhook_url: o.soldWebhookUrl || '',
    whatsapp_enabled: o.whatsappEnabled !== false,
    whatsapp_webhook_url: o.whatsappWebhookUrl || '',
    whatsapp_callmebot_key: o.whatsappCallMeBotKey || '',
    whatsapp_phones: o.whatsappPhones || [],
    data,
    created_at: o.createdAt || new Date().toISOString(),
    created_by: o.createdBy || null,
    suspended_at: o.suspendedAt || null,
    suspended_reason: o.suspendedReason || null
  };
}

function userFromRow(r) {
  const extra = r.data && typeof r.data === 'object' ? r.data : {};
  return {
    ...extra,
    id: r.id,
    orgId: r.org_id || DEFAULT_ORG_ID,
    name: r.name,
    email: r.email,
    password: r.password,
    role: r.role,
    teamId: r.team_id || null,
    active: r.active !== false,
    lastLoginAt: r.last_login_at || null,
    createdAt: r.created_at || null,
    provisionedBy: r.provisioned_by || null
  };
}

function userToRow(u) {
  const known = new Set(['id','orgId','name','email','password','role','teamId','active','lastLoginAt','createdAt','provisionedBy']);
  const data = {};
  Object.keys(u || {}).forEach(k => { if (!known.has(k)) data[k] = u[k]; });
  return {
    id: u.id,
    org_id: u.orgId || DEFAULT_ORG_ID,
    name: u.name || 'User',
    email: String(u.email || '').toLowerCase(),
    password: u.password,
    role: u.role || 'admin',
    team_id: u.teamId || null,
    active: u.active !== false,
    last_login_at: u.lastLoginAt || null,
    created_at: u.createdAt || new Date().toISOString(),
    provisioned_by: u.provisionedBy || null,
    data
  };
}

function entityFromRow(r) {
  const data = r.data && typeof r.data === 'object' ? { ...r.data } : {};
  return { ...data, id: r.id, orgId: r.org_id || data.orgId || DEFAULT_ORG_ID, name: r.name != null ? r.name : data.name };
}

function entityToRow(e) {
  const { id, orgId, name, ...rest } = e || {};
  return { id: id || uuidv4(), org_id: orgId || DEFAULT_ORG_ID, name: name || rest.name || 'Item', data: rest };
}

function auctionFromRow(r) {
  const data = r.data && typeof r.data === 'object' ? { ...r.data } : {};
  return { ...data, id: r.id, orgId: r.org_id || DEFAULT_ORG_ID, name: r.name || data.name, status: r.status || data.status || 'draft', createdAt: r.created_at || data.createdAt };
}

function auctionToRow(a) {
  const { id, orgId, name, status, createdAt, ...rest } = a || {};
  return {
    id: id || uuidv4(),
    org_id: orgId || DEFAULT_ORG_ID,
    name: name || 'Auction',
    status: status || 'draft',
    data: { ...rest, createdAt: createdAt || rest.createdAt },
    created_at: createdAt || new Date().toISOString()
  };
}

function soldFromRow(r) {
  const data = r.data && typeof r.data === 'object' ? { ...r.data } : {};
  return {
    ...data,
    id: r.id,
    orgId: r.org_id || DEFAULT_ORG_ID,
    auctionId: r.auction_id || data.auctionId,
    playerId: r.player_id || data.playerId,
    teamId: r.team_id || data.teamId,
    soldPrice: r.sold_price != null ? Number(r.sold_price) : data.soldPrice,
    soldAt: r.sold_at || data.soldAt
  };
}

function soldToRow(s) {
  const { id, orgId, auctionId, playerId, teamId, soldPrice, soldAt, ...rest } = s || {};
  return {
    id: id || uuidv4(),
    org_id: orgId || DEFAULT_ORG_ID,
    auction_id: auctionId || null,
    player_id: playerId || null,
    team_id: teamId || null,
    sold_price: soldPrice != null ? soldPrice : null,
    sold_at: soldAt || null,
    data: rest
  };
}

function bidFromRow(r) {
  const data = r.data && typeof r.data === 'object' ? { ...r.data } : {};
  return {
    ...data,
    id: r.id,
    orgId: r.org_id || DEFAULT_ORG_ID,
    auctionId: r.auction_id || data.auctionId,
    playerId: r.player_id || data.playerId,
    teamId: r.team_id || data.teamId,
    amount: r.amount != null ? Number(r.amount) : data.amount,
    createdAt: r.created_at || data.createdAt
  };
}

function bidToRow(b) {
  const { id, orgId, auctionId, playerId, teamId, amount, createdAt, ...rest } = b || {};
  return {
    id: id || uuidv4(),
    org_id: orgId || DEFAULT_ORG_ID,
    auction_id: auctionId || null,
    player_id: playerId || null,
    team_id: teamId || null,
    amount: amount != null ? amount : null,
    data: rest,
    created_at: createdAt || new Date().toISOString()
  };
}

function simpleFromRow(r) {
  const data = r.data && typeof r.data === 'object' ? { ...r.data } : {};
  return { ...data, id: r.id, orgId: r.org_id || data.orgId || DEFAULT_ORG_ID };
}

function simpleToRow(e) {
  const { id, orgId, ...rest } = e || {};
  return {
    id: id || uuidv4(),
    org_id: orgId || DEFAULT_ORG_ID,
    data: rest,
    created_at: rest.createdAt || new Date().toISOString()
  };
}

async function loadAllInto(db) {
  const sb = getSupabase();
  if (!sb) return false;
  const get = async (t) => {
    const { data, error } = await sb.from(t).select('*');
    if (error) { console.error('[db] load', t, error.message); return []; }
    return data || [];
  };
  const [orgs, users, teams, players, auctions, bids, sold, matches, payments, promos, audit, series, tournaments, fixtures, venues, broadcast] = await Promise.all([
    get('organizations'), get('users'), get('teams'), get('players'), get('auctions'), get('bids'),
    get('sold_players'), get('matches'), get('payments'), get('promo_codes'), get('audit_log'),
    get('series'), get('tournaments'), get('fixtures'), get('venues'), get('broadcast_settings')
  ]);
  db.organizations = orgs.map(orgFromRow);
  db.users = users.map(userFromRow);
  db.teams = teams.map(entityFromRow);
  db.players = players.map(entityFromRow);
  db.auctions = auctions.map(auctionFromRow);
  db.bids = bids.map(bidFromRow);
  db.soldPlayers = sold.map(soldFromRow);
  db.matches = matches.map(simpleFromRow);
  db.payments = payments.map(r => ({ ...(r.data || {}), id: r.id, orgId: r.org_id || (r.data || {}).orgId }));
  db.promoCodes = promos.map(r => ({ ...(r.data || {}), id: r.id, code: r.code || (r.data || {}).code }));
  db.auditLog = audit.map(r => ({ ...(r.data || {}), id: r.id, orgId: r.org_id || (r.data || {}).orgId, at: r.at || (r.data || {}).at }));
  db.series = series.map(simpleFromRow);
  db.tournaments = tournaments.map(simpleFromRow);
  db.fixtures = fixtures.map(simpleFromRow);
  db.venues = venues.map(simpleFromRow);
  db.broadcast = broadcast.map(r => ({ ...(r.data || {}), id: r.id, orgId: r.org_id }));
  console.log('[db] Supabase loaded', { orgs: db.organizations.length, users: db.users.length, players: db.players.length });
  return true;
}

let saveChain = Promise.resolve();

function saveAll(db) {
  const sb = getSupabase();
  if (!sb) return;
  saveChain = saveChain.then(async () => {
    const up = async (table, rows) => {
      if (!rows || !rows.length) return;
      const { error } = await sb.from(table).upsert(rows, { onConflict: 'id' });
      if (error) console.error('[db] upsert', table, error.message);
    };
    await up('organizations', (db.organizations || []).map(orgToRow));
    await up('users', (db.users || []).map(userToRow));
    await up('teams', (db.teams || []).map(entityToRow));
    await up('players', (db.players || []).map(entityToRow));
    await up('auctions', (db.auctions || []).map(auctionToRow));
    await up('bids', (db.bids || []).map(bidToRow));
    await up('sold_players', (db.soldPlayers || []).map(soldToRow));
    await up('matches', (db.matches || []).map(simpleToRow));
    await up('payments', (db.payments || []).map(p => ({
      id: p.id || uuidv4(), org_id: p.orgId || null, data: p, created_at: p.createdAt || new Date().toISOString()
    })));
    await up('promo_codes', (db.promoCodes || []).map(p => ({
      id: p.id || uuidv4(), code: String(p.code || '').toUpperCase(), data: p, created_at: p.createdAt || new Date().toISOString()
    })));
    await up('audit_log', (db.auditLog || []).slice(-500).map(e => ({
      id: e.id || uuidv4(), org_id: e.orgId || null, at: e.at || new Date().toISOString(), data: e
    })));
    await up('series', (db.series || []).map(simpleToRow));
    await up('tournaments', (db.tournaments || []).map(simpleToRow));
    await up('fixtures', (db.fixtures || []).map(simpleToRow));
    await up('venues', (db.venues || []).map(simpleToRow));
    await up('broadcast_settings', (db.broadcast || []).map(b => ({
      id: b.id || `bc-${b.orgId || DEFAULT_ORG_ID}`, org_id: b.orgId || DEFAULT_ORG_ID, data: b
    })));
  }).catch(e => console.error('[db] save', e.message));
}

module.exports = { isDbEnabled, loadAllInto, saveAll, DEFAULT_ORG_ID };
