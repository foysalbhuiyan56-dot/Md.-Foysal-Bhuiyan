/**
 * Super Admin 20-Email Whitelist & Member Activity Audit Engine
 * 100% Offline-First, Zero-Cost, strictly capped at 20 authorized emails.
 */

import { MasterWingName } from '../data/brands';
import { PREAUTHORIZED_TEAM_EMAILS, isPreauthorizedTeamEmail } from '../types/admin';

export interface WhitelistMember {
  id: string;
  email: string;
  displayName: string;
  role: 'Super Admin' | 'Wing Manager' | 'Creative Designer' | 'Operations Lead';
  assignedWing: MasterWingName | 'All Wings';
  status: 'active' | 'suspended';
  addedAt: number;
}

export interface MemberActivityLog {
  id: string;
  email: string;
  displayName: string;
  wing: string;
  actionType: string;
  targetLabel: string;
  details: string;
  timestamp: number;
}

export const SUPER_ADMIN_EMAIL = 'foysalbhuiyan56@gmail.com';
export const MAX_WHITELIST_LIMIT = 20;

const PREAUTHORIZED_TEAM_SEED: WhitelistMember[] = [
  {
    id: 'wl-team-foysalbhuiyan',
    email: 'alluracart.foysalbhuiyan@gmail.com',
    displayName: 'Foysal Bhuiyan (AlluraCart Team)',
    role: 'Wing Manager',
    assignedWing: 'All Wings',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 15,
  },
  {
    id: 'wl-team-hasan',
    email: 'alluracart.hasan@gmail.com',
    displayName: 'Hasan (AlluraCart Team)',
    role: 'Creative Designer',
    assignedWing: 'All Wings',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
  },
  {
    id: 'wl-team-kajoli',
    email: 'alluracart.kajoli@gmail.com',
    displayName: 'Kajoli (AlluraCart Team)',
    role: 'Creative Designer',
    assignedWing: 'All Wings',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 13,
  },
  {
    id: 'wl-team-kakoli',
    email: 'alluracart.kakoli@gmail.com',
    displayName: 'Kakoli (AlluraCart Team)',
    role: 'Operations Lead',
    assignedWing: 'All Wings',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 12,
  },
  {
    id: 'wl-team-ishan',
    email: 'alluracart.ishan@gmail.com',
    displayName: 'Ishan (AlluraCart Team)',
    role: 'Creative Designer',
    assignedWing: 'All Wings',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 11,
  },
  {
    id: 'wl-team-rabbi',
    email: 'alluracart.rabbi@gmail.com',
    displayName: 'Rabbi (AlluraCart Team)',
    role: 'Operations Lead',
    assignedWing: 'All Wings',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 10,
  },
];

const DEFAULT_WHITELIST: WhitelistMember[] = [
  {
    id: 'wl-superadmin',
    email: SUPER_ADMIN_EMAIL,
    displayName: 'Foysal Bhuiyan (Super Admin)',
    role: 'Super Admin',
    assignedWing: 'All Wings',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 30,
  },
  ...PREAUTHORIZED_TEAM_SEED,
  {
    id: 'wl-alluracart',
    email: 'alluracart.lead@alluraventures.com',
    displayName: 'AlluraCart Retail Lead',
    role: 'Wing Manager',
    assignedWing: 'AlluraCart',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 10,
  },
  {
    id: 'wl-alluraexpress',
    email: 'express.dispatch@alluraventures.com',
    displayName: 'Express Logistics Ops',
    role: 'Operations Lead',
    assignedWing: 'AlluraExpress',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 9,
  },
  {
    id: 'wl-beautycare',
    email: 'beautycare.editor@alluraventures.com',
    displayName: 'BeautyCare Creative Specialist',
    role: 'Creative Designer',
    assignedWing: 'AlluraBeautyCare',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 8,
  },
  {
    id: 'wl-pureharvest',
    email: 'pureharvest.agro@alluraventures.com',
    displayName: 'Pure Harvest Agro Manager',
    role: 'Wing Manager',
    assignedWing: 'Pure Harvest BD',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 7,
  },
  {
    id: 'wl-purebdfood',
    email: 'purebdfood.ops@alluraventures.com',
    displayName: 'PureBD Food Operations',
    role: 'Operations Lead',
    assignedWing: 'PureBD Food',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 6,
  },
  {
    id: 'wl-naturavey',
    email: 'naturavey.herbal@alluraventures.com',
    displayName: 'NaturaVey Product Manager',
    role: 'Wing Manager',
    assignedWing: 'NaturaVey',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
  },
  {
    id: 'wl-publications',
    email: 'publications.editorial@alluraventures.com',
    displayName: 'Allura Publications Editor',
    role: 'Creative Designer',
    assignedWing: 'Allura Publications',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 4,
  },
  {
    id: 'wl-allurafood',
    email: 'allurafood.kitchen@alluraventures.com',
    displayName: 'AlluraFood Master Chef / Ops',
    role: 'Operations Lead',
    assignedWing: 'AlluraFood',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
  },
  {
    id: 'wl-marketplace',
    email: 'b2b.corporate@alluraventures.com',
    displayName: 'Marketplace B2B Sales Director',
    role: 'Wing Manager',
    assignedWing: 'Marketplace B2B Sales',
    status: 'active',
    addedAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
  },
];

const STORAGE_KEY_WHITELIST = 'allura_whitelist_members_v2';
const STORAGE_KEY_ACTIVITIES = 'allura_member_activity_logs_v2';

class SuperAdminWhitelistManager {
  private members: WhitelistMember[] = [];
  private activityLogs: MemberActivityLog[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_WHITELIST);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const merged: WhitelistMember[] = [...parsed];
          for (const seed of PREAUTHORIZED_TEAM_SEED) {
            const exists = merged.some(
              (m) => m.email.trim().toLowerCase() === seed.email.trim().toLowerCase()
            );
            if (!exists) {
              if (merged.length >= MAX_WHITELIST_LIMIT) {
                const removableIdx = merged.findIndex(
                  (m) =>
                    m.email.trim().toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase() &&
                    !isPreauthorizedTeamEmail(m.email) &&
                    m.email.endsWith('@alluraventures.com')
                );
                if (removableIdx !== -1) {
                  merged.splice(removableIdx, 1);
                }
              }
              if (merged.length < MAX_WHITELIST_LIMIT) {
                merged.splice(1, 0, seed);
              }
            }
          }
          this.members = merged.slice(0, MAX_WHITELIST_LIMIT);
        } else {
          this.members = [...DEFAULT_WHITELIST];
        }
      } else {
        this.members = [...DEFAULT_WHITELIST];
      }
    } catch {
      this.members = [...DEFAULT_WHITELIST];
    }

    try {
      const logs = localStorage.getItem(STORAGE_KEY_ACTIVITIES);
      if (logs) {
        this.activityLogs = JSON.parse(logs);
      }
    } catch {
      this.activityLogs = [];
    }
  }

  private saveMembers() {
    try {
      localStorage.setItem(STORAGE_KEY_WHITELIST, JSON.stringify(this.members));
    } catch {
      // ignore
    }
    this.notify();
  }

  private saveLogs() {
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVITIES, JSON.stringify(this.activityLogs));
    } catch {
      // ignore
    }
    this.notify();
  }

  private notify() {
    for (const l of this.listeners) {
      l();
    }
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  public getMembers(): WhitelistMember[] {
    return [...this.members];
  }

  public getActivityLogs(): MemberActivityLog[] {
    return [...this.activityLogs];
  }

  public isEmailWhitelisted(email: string): { allowed: boolean; member?: WhitelistMember } {
    const clean = (email || '').trim().toLowerCase();
    if (!clean) return { allowed: false };
    if (clean === SUPER_ADMIN_EMAIL.toLowerCase()) {
      return {
        allowed: true,
        member: {
          id: 'wl-superadmin',
          email: SUPER_ADMIN_EMAIL,
          displayName: 'Foysal Bhuiyan (Super Admin)',
          role: 'Super Admin',
          assignedWing: 'All Wings',
          status: 'active',
          addedAt: Date.now(),
        },
      };
    }
    const found = this.members.find((m) => m.email.trim().toLowerCase() === clean);
    if (found) {
      return found.status === 'active' ? { allowed: true, member: found } : { allowed: false };
    }
    if (PREAUTHORIZED_TEAM_EMAILS.includes(clean as (typeof PREAUTHORIZED_TEAM_EMAILS)[number])) {
      const seed = PREAUTHORIZED_TEAM_SEED.find((s) => s.email.toLowerCase() === clean);
      if (seed) return { allowed: true, member: seed };
    }
    return { allowed: false };
  }

  public addMember(member: Omit<WhitelistMember, 'id' | 'addedAt'>): { success: boolean; message: string } {
    if (this.members.length >= MAX_WHITELIST_LIMIT) {
      return {
        success: false,
        message: `Maximum whitelist limit of ${MAX_WHITELIST_LIMIT} emails reached. Remove an inactive email first.`,
      };
    }

    const cleanEmail = member.email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, message: 'Please provide a valid email address.' };
    }

    if (this.members.some((m) => m.email.trim().toLowerCase() === cleanEmail)) {
      return { success: false, message: 'This email is already on the whitelist.' };
    }

    const newEntry: WhitelistMember = {
      ...member,
      id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      addedAt: Date.now(),
    };

    this.members.push(newEntry);
    this.saveMembers();
    return { success: true, message: `Successfully added ${cleanEmail} to the 20-email whitelist.` };
  }

  public updateMember(id: string, updates: Partial<WhitelistMember>): { success: boolean; message: string } {
    const idx = this.members.findIndex((m) => m.id === id);
    if (idx === -1) return { success: false, message: 'Member not found.' };

    this.members[idx] = { ...this.members[idx], ...updates };
    this.saveMembers();
    return { success: true, message: 'Member updated successfully.' };
  }

  public removeMember(id: string): { success: boolean; message: string } {
    const member = this.members.find((m) => m.id === id);
    if (!member) return { success: false, message: 'Member not found.' };

    if (member.email.trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      return { success: false, message: 'Cannot remove the primary Super Admin email.' };
    }

    this.members = this.members.filter((m) => m.id !== id);
    this.saveMembers();
    return { success: true, message: `Removed ${member.email} from the whitelist.` };
  }

  public logAction(email: string, wing: string, actionType: string, targetLabel: string, details = '') {
    const cleanEmail = (email || SUPER_ADMIN_EMAIL).trim().toLowerCase();
    const member = this.members.find((m) => m.email.trim().toLowerCase() === cleanEmail);
    const displayName = member?.displayName || (cleanEmail === SUPER_ADMIN_EMAIL.toLowerCase() ? 'Foysal Bhuiyan (Super Admin)' : cleanEmail);

    const log: MemberActivityLog = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      displayName,
      wing,
      actionType,
      targetLabel,
      details,
      timestamp: Date.now(),
    };

    this.activityLogs.unshift(log);
    if (this.activityLogs.length > 200) {
      this.activityLogs.pop();
    }
    this.saveLogs();
  }

  public clearActivityLogs() {
    this.activityLogs = [];
    this.saveLogs();
  }
}

export const superAdminWhitelist = new SuperAdminWhitelistManager();
