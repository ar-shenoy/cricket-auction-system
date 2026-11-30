const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { isDbEnabled, loadAllInto, saveAll } = require('./store_supabase_io');

const DATA_FILE = path.join(__dirname, 'db.json');
const DEFAULT_ORG_ID = 'org-default';

const PLATFORM_DEVELOPER = {
  id: 'dev-001',
  name: 'Platform Developer',
  email: 'developer@auction.com',
  password: 'devxai2026',
  role: 'developer',
  teamId: null,
  orgId: DEFAULT_ORG_ID
};

const defaultData = {
  organizations: [
    {
      id: DEFAULT_ORG_ID,
      name: 'Default League',
      slug: 'default',
      plan: 'free',
      planExpiresAt: null,
      razorpaySubId: null,
      createdAt: new Date().toISOString()
    }
  ],
  users: [
    {
      id: 'admin-001',
      name: 'Super Admin',
      email: 'admin@auction.com',
      password: 'admin123',
      role: 'admin',
      teamId: null,
      orgId: DEFAULT_ORG_ID
    },
    { ...PLATFORM_DEVELOPER }
  ],
  teams: [],
  players: [],
  auctions: [],
  bids: [],
  soldPlayers: [],
  matches: [],
  payments: [],
  promoCodes: [],
  auditLog: [],
  broadcast: [],
  series: [],
  fixtures: [],
  tournaments: [],
  venues: []
};

function ensureDeveloper(users) {
  if (!Array.isArray(users)) return [JSON.parse(JSON.stringify(PLATFORM_DEVELOPER))];
  const idx = users.findIndex(u => (u.email || '').toLowerCase() === 'developer@auction.com');
  if (idx < 0) {
    users.push(JSON.parse(JSON.stringify(PLATFORM_DEVELOPER)));
  } else {
    const u = users[idx];
    u.role = 'developer';
    u.email = 'developer@auction.com';
    u.name = u.name || 'Platform Developer';
    const pw = String(u.password || '');
    const hashed = pw.startsWith('$2a$') || pw.startsWith('$2b$');
    if (!hashed && pw !== 'devxai2026') {
      u.password = 'devxai2026';
    }
    if (!hashed && !pw) u.password = 'devxai2026';
  }
  return users;
}

function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const data = JSON.parse(raw);
      if (!Array.isArray(data.organizations) || data.organizations.length === 0) {
        data.organizations = JSON.parse(JSON.stringify(defaultData.organizations));
      }
      if (!Array.isArray(data.users)) data.users = [];
      data.users = ensureDeveloper(data.users);
      if (!Array.isArray(data.matches)) data.matches = [];
      if (!Array.isArray(data.payments)) data.payments = [];
      if (!Array.isArray(data.promoCodes)) data.promoCodes = [];
      if (!Array.isArray(data.auditLog)) data.auditLog = [];
      if (!Array.isArray(data.broadcast)) data.broadcast = [];
      if (!Array.isArray(data.series)) data.series = [];
      if (!Array.isArray(data.fixtures)) data.fixtures = [];
      if (!Array.isArray(data.tournaments)) data.tournaments = [];
      if (!Array.isArray(data.venues)) data.venues = [];
      const orgId = data.organizations[0]?.id || DEFAULT_ORG_ID;
      ['users', 'teams', 'players', 'auctions', 'bids', 'soldPlayers', 'matches', 'fixtures', 'tournaments', 'venues', 'series', 'payments', 'auditLog'].forEach(key => {
        if (!Array.isArray(data[key])) data[key] = [];
        data[key].forEach(row => {
          if (row && !row.orgId) row.orgId = orgId;
        });
      });
      return data;
    }
  } catch (err) {
    console.error('Error loading data:', err.message);
  }
  return JSON.parse(JSON.stringify(defaultData));
}

function saveData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error saving data:', err.message);
  }
}

let db = loadData();
saveData(db);

if (isDbEnabled()) {
  loadAllInto(db).then((ok) => {
    if (ok) {
      const hasDev = (db.users || []).some(u => (u.email || '').toLowerCase() === 'developer@auction.com');
      if (!hasDev) {
        db.users = db.users || [];
        db.users.push(JSON.parse(JSON.stringify(PLATFORM_DEVELOPER)));
      }
      if (!(db.organizations || []).length) {
        db.organizations = JSON.parse(JSON.stringify(defaultData.organizations));
      }
      console.log('[store] Using Supabase backend');
      saveAll(db);
    } else {
      console.warn('[store] Supabase load failed — using file');
    }
  }).catch((e) => console.error('[store] boot', e.message));
} else {
  console.log('[store] File mode — set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY to use Postgres');
}

function persist() {
  saveData(db);
  if (isDbEnabled()) saveAll(db);
}

function byOrg(arr, orgId) {
  if (!orgId) return arr || [];
  return (arr || []).filter(x => x.orgId === orgId || (!x.orgId && orgId === DEFAULT_ORG_ID));
}

module.exports = {
  DEFAULT_ORG_ID,
  isDbEnabled,
  getData: () => db,
  setData: (newData) => {
    db = newData;
    persist();
  },
  persist,
  getUsers: (orgId) => (orgId ? byOrg(db.users, orgId) : db.users),
  getAllUsers: () => db.users,
  getTeams: (orgId) => byOrg(db.teams, orgId),
  getPlayers: (orgId) => byOrg(db.players, orgId),
  getAuctions: (orgId) => byOrg(db.auctions, orgId),
  getBids: (orgId) => byOrg(db.bids, orgId),
  getSoldPlayers: (orgId) => byOrg(db.soldPlayers, orgId),
  getMatches: (orgId) => {
    if (!Array.isArray(db.matches)) db.matches = [];
    return orgId ? byOrg(db.matches, orgId) : db.matches;
  },
  getOrganizations: () => {
    if (!Array.isArray(db.organizations)) db.organizations = [];
    return db.organizations;
  },
  getPayments: (orgId) => byOrg(db.payments || [], orgId),
  getOrgById: (id) => (db.organizations || []).find(o => o.id === id) || null,
  getOrgBySlug: (slug) =>
    (db.organizations || []).find(o => o.slug === String(slug).toLowerCase()) || null,

  addUser: (user) => {
    user.id = user.id || uuidv4();
    if (!user.orgId) user.orgId = DEFAULT_ORG_ID;
    db.users.push(user);
    persist();
    return user;
  },
  updateUser: (id, updates) => {
    const idx = db.users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    db.users[idx] = { ...db.users[idx], ...updates };
    persist();
    return db.users[idx];
  },
  addTeam: (team) => {
    team.id = team.id || uuidv4();
    if (!team.orgId) team.orgId = DEFAULT_ORG_ID;
    db.teams.push(team);
    persist();
    return team;
  },
  updateTeam: (id, updates) => {
    const idx = db.teams.findIndex(t => t.id === id);
    if (idx === -1) return null;
    db.teams[idx] = { ...db.teams[idx], ...updates };
    persist();
    return db.teams[idx];
  },
  deleteTeam: (id) => {
    const idx = db.teams.findIndex(t => t.id === id);
    if (idx === -1) return false;
    db.teams.splice(idx, 1);
    persist();
    return true;
  },
  addPlayer: (player) => {
    player.id = player.id || uuidv4();
    if (!player.orgId) player.orgId = DEFAULT_ORG_ID;
    db.players.push(player);
    persist();
    return player;
  },
  updatePlayer: (id, updates) => {
    const idx = db.players.findIndex(p => p.id === id);
    if (idx === -1) return null;
    db.players[idx] = { ...db.players[idx], ...updates };
    persist();
    return db.players[idx];
  },
  deletePlayer: (id) => {
    const idx = db.players.findIndex(p => p.id === id);
    if (idx === -1) return false;
    db.players.splice(idx, 1);
    persist();
    return true;
  },
  addAuction: (auction) => {
    auction.id = auction.id || uuidv4();
    if (!auction.orgId) auction.orgId = DEFAULT_ORG_ID;
    db.auctions.push(auction);
    persist();
    return auction;
  },
  updateAuction: (id, updates) => {
    const idx = db.auctions.findIndex(a => a.id === id);
    if (idx === -1) return null;
    db.auctions[idx] = { ...db.auctions[idx], ...updates };
    persist();
    return db.auctions[idx];
  },
  addBid: (bid) => {
    bid.id = bid.id || uuidv4();
    if (!bid.orgId) bid.orgId = DEFAULT_ORG_ID;
    db.bids.push(bid);
    persist();
    return bid;
  },
  removeBid: (id) => {
    const idx = db.bids.findIndex(b => b.id === id);
    if (idx === -1) return false;
    db.bids.splice(idx, 1);
    persist();
    return true;
  },
  addSoldPlayer: (row) => {
    row.id = row.id || uuidv4();
    if (!row.orgId) row.orgId = DEFAULT_ORG_ID;
    db.soldPlayers.push(row);
    persist();
    return row;
  },
  updateSoldPlayer: (id, updates) => {
    const idx = db.soldPlayers.findIndex(s => s.id === id);
    if (idx === -1) return null;
    db.soldPlayers[idx] = { ...db.soldPlayers[idx], ...updates };
    persist();
    return db.soldPlayers[idx];
  },
  deleteSoldPlayer: (id) => {
    const idx = db.soldPlayers.findIndex(s => s.id === id);
    if (idx === -1) return false;
    db.soldPlayers.splice(idx, 1);
    persist();
    return true;
  },
  addMatch: (match) => {
    if (!Array.isArray(db.matches)) db.matches = [];
    match.id = match.id || uuidv4();
    if (!match.orgId) match.orgId = DEFAULT_ORG_ID;
    db.matches.push(match);
    persist();
    return match;
  },
  updateMatch: (id, updates) => {
    if (!Array.isArray(db.matches)) db.matches = [];
    const idx = db.matches.findIndex(m => m.id === id);
    if (idx === -1) return null;
    db.matches[idx] = { ...db.matches[idx], ...updates };
    persist();
    return db.matches[idx];
  },
  addOrganization: (org) => {
    if (!Array.isArray(db.organizations)) db.organizations = [];
    org.id = org.id || uuidv4();
    db.organizations.push(org);
    persist();
    return org;
  },
  updateOrganization: (id, updates) => {
    const idx = (db.organizations || []).findIndex(o => o.id === id);
    if (idx === -1) return null;
    db.organizations[idx] = { ...db.organizations[idx], ...updates };
    persist();
    return db.organizations[idx];
  },
  addPayment: (payment) => {
    if (!Array.isArray(db.payments)) db.payments = [];
    payment.id = payment.id || uuidv4();
    db.payments.push(payment);
    persist();
    return payment;
  },
  updatePayment: (id, updates) => {
    if (!Array.isArray(db.payments)) db.payments = [];
    const idx = db.payments.findIndex(p => p.id === id);
    if (idx === -1) return null;
    db.payments[idx] = { ...db.payments[idx], ...updates };
    persist();
    return db.payments[idx];
  },

  getPromoCodes: () => {
    if (!Array.isArray(db.promoCodes)) db.promoCodes = [];
    return db.promoCodes;
  },
  getPromoByCode: (code) => {
    if (!Array.isArray(db.promoCodes)) db.promoCodes = [];
    const c = String(code || '').trim().toUpperCase();
    return db.promoCodes.find(p => String(p.code || '').toUpperCase() === c) || null;
  },
  addPromoCode: (row) => {
    if (!Array.isArray(db.promoCodes)) db.promoCodes = [];
    row.id = row.id || uuidv4();
    row.code = String(row.code || '').trim().toUpperCase();
    row.redeemedCount = row.redeemedCount || 0;
    row.createdAt = row.createdAt || new Date().toISOString();
    db.promoCodes.push(row);
    persist();
    return row;
  },
  updatePromoCode: (id, updates) => {
    if (!Array.isArray(db.promoCodes)) db.promoCodes = [];
    const idx = db.promoCodes.findIndex(p => p.id === id);
    if (idx === -1) return null;
    db.promoCodes[idx] = { ...db.promoCodes[idx], ...updates };
    if (updates.code != null) db.promoCodes[idx].code = String(updates.code).trim().toUpperCase();
    persist();
    return db.promoCodes[idx];
  },
  deletePromoCode: (id) => {
    if (!Array.isArray(db.promoCodes)) db.promoCodes = [];
    const idx = db.promoCodes.findIndex(p => p.id === id);
    if (idx === -1) return false;
    db.promoCodes.splice(idx, 1);
    persist();
    return true;
  },
  incrementPromoRedemption: (id) => {
    if (!Array.isArray(db.promoCodes)) db.promoCodes = [];
    const idx = db.promoCodes.findIndex(p => p.id === id);
    if (idx === -1) return null;
    db.promoCodes[idx].redeemedCount = (db.promoCodes[idx].redeemedCount || 0) + 1;
    persist();
    return db.promoCodes[idx];
  },

  getAuditLog: (orgId) => {
    if (!Array.isArray(db.auditLog)) db.auditLog = [];
    return orgId ? byOrg(db.auditLog, orgId) : db.auditLog;
  },
  addAuditLog: (entry) => {
    if (!Array.isArray(db.auditLog)) db.auditLog = [];
    const row = {
      id: entry.id || uuidv4(),
      orgId: entry.orgId || DEFAULT_ORG_ID,
      ...entry,
      at: entry.at || new Date().toISOString()
    };
    db.auditLog.push(row);
    persist();
    return row;
  },

  getSeries: (orgId) => {
    if (!Array.isArray(db.series)) db.series = [];
    return orgId ? byOrg(db.series, orgId) : db.series;
  },
  addSeries: (row) => {
    if (!Array.isArray(db.series)) db.series = [];
    row.id = row.id || uuidv4();
    if (!row.orgId) row.orgId = DEFAULT_ORG_ID;
    db.series.push(row); persist(); return row;
  },
  updateSeries: (id, updates) => {
    if (!Array.isArray(db.series)) db.series = [];
    const idx = db.series.findIndex(x => x.id === id);
    if (idx === -1) return null;
    db.series[idx] = { ...db.series[idx], ...updates }; persist(); return db.series[idx];
  },
  getTournaments: (orgId) => {
    if (!Array.isArray(db.tournaments)) db.tournaments = [];
    return orgId ? byOrg(db.tournaments, orgId) : db.tournaments;
  },
  getFixtures: (orgId) => {
    if (!Array.isArray(db.fixtures)) db.fixtures = [];
    return orgId ? byOrg(db.fixtures, orgId) : db.fixtures;
  },
  getVenues: (orgId) => {
    if (!Array.isArray(db.venues)) db.venues = [];
    return orgId ? byOrg(db.venues, orgId) : db.venues;
  },
  addTournament: (row) => {
    if (!Array.isArray(db.tournaments)) db.tournaments = [];
    row.id = row.id || uuidv4();
    if (!row.orgId) row.orgId = DEFAULT_ORG_ID;
    db.tournaments.push(row); persist(); return row;
  },
  updateTournament: (id, updates) => {
    if (!Array.isArray(db.tournaments)) db.tournaments = [];
    const idx = db.tournaments.findIndex(x => x.id === id);
    if (idx === -1) return null;
    db.tournaments[idx] = { ...db.tournaments[idx], ...updates }; persist(); return db.tournaments[idx];
  },
  addFixture: (row) => {
    if (!Array.isArray(db.fixtures)) db.fixtures = [];
    row.id = row.id || uuidv4();
    if (!row.orgId) row.orgId = DEFAULT_ORG_ID;
    db.fixtures.push(row); persist(); return row;
  },
  updateFixture: (id, updates) => {
    if (!Array.isArray(db.fixtures)) db.fixtures = [];
    const idx = db.fixtures.findIndex(x => x.id === id);
    if (idx === -1) return null;
    db.fixtures[idx] = { ...db.fixtures[idx], ...updates }; persist(); return db.fixtures[idx];
  },
  deleteFixture: (id) => {
    if (!Array.isArray(db.fixtures)) db.fixtures = [];
    const idx = db.fixtures.findIndex(x => x.id === id);
    if (idx === -1) return false;
    db.fixtures.splice(idx, 1); persist(); return true;
  },
  addVenue: (row) => {
    if (!Array.isArray(db.venues)) db.venues = [];
    row.id = row.id || uuidv4();
    if (!row.orgId) row.orgId = DEFAULT_ORG_ID;
    db.venues.push(row); persist(); return row;
  },
  updateVenue: (id, updates) => {
    if (!Array.isArray(db.venues)) db.venues = [];
    const idx = db.venues.findIndex(x => x.id === id);
    if (idx === -1) return null;
    db.venues[idx] = { ...db.venues[idx], ...updates }; persist(); return db.venues[idx];
  },
  deleteVenue: (id) => {
    if (!Array.isArray(db.venues)) db.venues = [];
    const idx = db.venues.findIndex(x => x.id === id);
    if (idx === -1) return false;
    db.venues.splice(idx, 1); persist(); return true;
  },

  purgeExpiredPhotos: (retentionDays = 15) => {
    const cutoffMs = retentionDays * 24 * 60 * 60 * 1000;
    const now = Date.now();
    let cleared = 0;
    const orgLastEnd = {};
    (db.auctions || []).forEach(a => {
      if (a.status === 'completed' && a.completedAt) {
        const t = new Date(a.completedAt).getTime();
        if (!orgLastEnd[a.orgId] || t > orgLastEnd[a.orgId]) orgLastEnd[a.orgId] = t;
      }
    });
    (db.matches || []).forEach(m => {
      if (m.status === 'completed') {
        const t = new Date(m.updatedAt || m.createdAt).getTime();
        if (!orgLastEnd[m.orgId] || t > orgLastEnd[m.orgId]) orgLastEnd[m.orgId] = t;
      }
    });
    (db.players || []).forEach(p => {
      const end = orgLastEnd[p.orgId];
      if (end && now - end > cutoffMs && p.photoUrl) { p.photoUrl = null; cleared++; }
    });
    (db.teams || []).forEach(t => {
      const end = orgLastEnd[t.orgId];
      if (end && now - end > cutoffMs && t.logoUrl) { t.logoUrl = null; cleared++; }
    });
    if (cleared > 0) persist();
    return cleared;
  }
};
