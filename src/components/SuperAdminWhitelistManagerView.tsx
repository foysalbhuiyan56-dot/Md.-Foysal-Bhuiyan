import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, UserPlus, Trash2, Edit2, Search, 
  CheckCircle2, Clock, Mail, Filter, AlertCircle, RefreshCw
} from 'lucide-react';
import { 
  superAdminWhitelist, 
  WhitelistMember, 
  MemberActivityLog, 
  MAX_WHITELIST_LIMIT,
  SUPER_ADMIN_EMAIL
} from '../utils/superAdminWhitelist';
import { MASTER_WING_NAMES, MasterWingName } from '../data/brands';

interface SuperAdminWhitelistManagerViewProps {
  language?: 'en' | 'bn';
  currentMemberEmail?: string;
}

export const SuperAdminWhitelistManagerView: React.FC<SuperAdminWhitelistManagerViewProps> = ({
  language = 'en',
  currentMemberEmail = SUPER_ADMIN_EMAIL,
}) => {
  const [members, setMembers] = useState<WhitelistMember[]>(() => superAdminWhitelist.getMembers());
  const [logs, setLogs] = useState<MemberActivityLog[]>(() => superAdminWhitelist.getActivityLogs());
  const [activeTab, setActiveTab] = useState<'members' | 'logs'>('members');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Member Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'Wing Manager' | 'Creative Designer' | 'Operations Lead'>('Wing Manager');
  const [newWing, setNewWing] = useState<MasterWingName | 'All Wings'>('All Wings');

  // Edit Member State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<WhitelistMember['role']>('Wing Manager');
  const [editWing, setEditWing] = useState<MasterWingName | 'All Wings'>('All Wings');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = superAdminWhitelist.subscribe(() => {
      setMembers(superAdminWhitelist.getMembers());
      setLogs(superAdminWhitelist.getActivityLogs());
    });
    return unsub;
  }, []);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);

    const res = superAdminWhitelist.addMember({
      email: newEmail,
      displayName: newName.trim() || newEmail.split('@')[0],
      role: newRole,
      assignedWing: newWing,
      status: 'active',
    });

    if (res.success) {
      setNotice(res.message);
      setNewEmail('');
      setNewName('');
      setShowAddForm(false);
      superAdminWhitelist.logAction(
        currentMemberEmail,
        newWing,
        'Member Whitelisted',
        newEmail,
        `Added by Super Admin with role ${newRole}`
      );
    } else {
      setErrorMsg(res.message);
    }
  };

  const startEditing = (member: WhitelistMember) => {
    setEditingId(member.id);
    setEditName(member.displayName);
    setEditRole(member.role);
    setEditWing(member.assignedWing);
    setEditStatus(member.status);
    setErrorMsg(null);
    setNotice(null);
  };

  const handleSaveEdit = (member: WhitelistMember) => {
    const res = superAdminWhitelist.updateMember(member.id, {
      displayName: editName.trim() || member.displayName,
      role: member.email === SUPER_ADMIN_EMAIL ? 'Super Admin' : editRole,
      assignedWing: editWing,
      status: member.email === SUPER_ADMIN_EMAIL ? 'active' : editStatus,
    });
    if (res.success) {
      setNotice(res.message);
      setEditingId(null);
      superAdminWhitelist.logAction(
        currentMemberEmail,
        editWing,
        'Member Updated',
        member.email,
        `Updated role=${editRole}, wing=${editWing}, status=${editStatus}`
      );
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleRemove = (id: string, email: string) => {
    if (confirm(language === 'bn' ? `আপনি কি ${email} কে হোয়াইটলিস্ট থেকে বাদ দিতে চান?` : `Remove ${email} from the whitelist?`)) {
      const res = superAdminWhitelist.removeMember(id);
      if (res.success) {
        setNotice(res.message);
        superAdminWhitelist.logAction(
          currentMemberEmail,
          'All Wings',
          'Member Removed',
          email,
          'Removed from authorized whitelist'
        );
      } else {
        setErrorMsg(res.message);
      }
    }
  };

  const filteredMembers = members.filter((m) => {
    const q = searchQuery.toLowerCase();
    return m.email.toLowerCase().includes(q) || m.displayName.toLowerCase().includes(q) || m.assignedWing.toLowerCase().includes(q);
  });

  const filteredLogs = logs.filter((l) => {
    const q = searchQuery.toLowerCase();
    return l.email.toLowerCase().includes(q) || l.wing.toLowerCase().includes(q) || l.actionType.toLowerCase().includes(q) || l.targetLabel.toLowerCase().includes(q);
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-6">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            {language === 'bn' ? 'সুপার অ্যাডমিন ২০-ইমেইল সিকিউর হোয়াইটলিস্ট' : 'Super Admin 20-Email Secure Whitelist'}
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {language === 'bn' ? 'টিম মেম্বার অনুমোদন ও রিয়েল-টাইম অ্যাক্টিভিটি অডিট' : 'Authorized Member Governance & Real-Time Audit Log'}
          </h2>
          <p className="text-xs text-slate-500">
            {language === 'bn'
              ? `সুপার অ্যাডমিন অনুমোদিত ${MAX_WHITELIST_LIMIT}টি ইমেইলকে ${MASTER_WING_NAMES.length}টি মাস্টার উইং-এ এক্সেস দিন এবং প্রতিটি পদক্ষেপ স্বয়ংক্রিয়ভাবে ট্র্যাক করুন।`
              : `Strictly restrict dashboard access to ${MAX_WHITELIST_LIMIT} authorized team emails across all ${MASTER_WING_NAMES.length} wings and audit every action live.`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">
              {language === 'bn' ? 'হোয়াইটলিস্ট ক্যাপাসিটি' : 'Whitelist Capacity'}
            </span>
            <div className="text-base font-bold font-mono text-slate-900">
              {members.length} / {MAX_WHITELIST_LIMIT} <span className="text-xs text-slate-400 font-normal">Emails</span>
            </div>
          </div>
          {members.length < MAX_WHITELIST_LIMIT && (
            <button
              type="button"
              onClick={() => setShowAddForm((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs"
            >
              <UserPlus className="w-3.5 h-3.5 text-amber-400" />
              {language === 'bn' ? 'নতুন মেম্বার যুক্ত করুন' : 'Add Team Email'}
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-700 font-bold">×</button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-900 rounded-xl text-xs flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-red-700 font-bold">×</button>
        </div>
      )}

      {/* Add Member Form Drawer/Card */}
      {showAddForm && (
        <form onSubmit={handleAddMember} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-amber-600" />
              {language === 'bn' ? 'নতুন অনুমোদিত টিম মেম্বার যোগ করুন (Max 20)' : 'Authorize New Team Member (Max 20)'}
            </h3>
            <button type="button" onClick={() => setShowAddForm(false)} className="text-xs text-slate-500 hover:text-slate-800">
              {language === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                {language === 'bn' ? 'টিম সদস্যের ইমেইল' : 'Member Email'}
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="name@alluraventures.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                {language === 'bn' ? 'নাম / পদবি' : 'Display Name'}
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Asif Mahmud"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                {language === 'bn' ? 'ভূমিকা (Role)' : 'Role'}
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Wing Manager">Wing Manager</option>
                <option value="Creative Designer">Creative Designer</option>
                <option value="Operations Lead">Operations Lead</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                {language === 'bn' ? 'নির্দিষ্ট উইং বরাদ্দ' : 'Assigned Wing'}
              </label>
              <select
                value={newWing}
                onChange={(e) => setNewWing(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="All Wings">All Wings (Full Access)</option>
                {MASTER_WING_NAMES.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit"
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs shadow-xs"
            >
              {language === 'bn' ? 'অনুমোদন নিশ্চিত করুন' : 'Confirm Authorization'}
            </button>
          </div>
        </form>
      )}

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'members'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {language === 'bn' ? `অনুমোদিত মেম্বার (${members.length})` : `Whitelisted Members (${members.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'logs'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {language === 'bn' ? `অ্যাক্টিভিটি অডিট লগ (${logs.length})` : `Activity Audit Log (${logs.length})`}
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === 'bn' ? 'ইমেইল বা উইং দিয়ে খুঁজুন...' : 'Filter by email, wing, or action...'}
            className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white w-full sm:w-64"
          />
        </div>
      </div>

      {/* Tab 1: Members Table */}
      {activeTab === 'members' && (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Member Details</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Assigned Wing</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.map((member) => {
                const isEditing = editingId === member.id;
                return (
                  <tr key={member.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white mb-1"
                        />
                      ) : (
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          {member.displayName}
                          {member.email === SUPER_ADMIN_EMAIL && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#D4AF37] text-[#0B132B]">
                              Super Admin
                            </span>
                          )}
                        </div>
                      )}
                      <div className="text-[11px] font-mono text-slate-500">{member.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">
                      {isEditing && member.email !== SUPER_ADMIN_EMAIL ? (
                        <select
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value as WhitelistMember['role'])}
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value="Wing Manager">Wing Manager</option>
                          <option value="Creative Designer">Creative Designer</option>
                          <option value="Operations Lead">Operations Lead</option>
                        </select>
                      ) : (
                        member.role
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <select
                          value={editWing}
                          onChange={(e) => setEditWing(e.target.value as MasterWingName | 'All Wings')}
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value="All Wings">All Wings</option>
                          {MASTER_WING_NAMES.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {member.assignedWing}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing && member.email !== SUPER_ADMIN_EMAIL ? (
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as 'active' | 'suspended')}
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value="active">Active</option>
                          <option value="suspended">Suspended</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                            member.status === 'active' ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              member.status === 'active' ? 'bg-emerald-500' : 'bg-red-500'
                            }`}
                          />
                          {member.status === 'active' ? 'Active' : 'Suspended'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(member)}
                              className="px-2 py-1 text-[11px] font-bold bg-emerald-600 text-white rounded hover:bg-emerald-700"
                            >
                              {language === 'bn' ? 'সেভ' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-2 py-1 text-[11px] font-semibold bg-slate-200 text-slate-700 rounded hover:bg-slate-300"
                            >
                              {language === 'bn' ? 'বাতিল' : 'Cancel'}
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditing(member)}
                              className="p-1.5 text-slate-400 hover:text-amber-600 rounded hover:bg-amber-50"
                              title={language === 'bn' ? 'এডিট করুন' : 'Edit Member'}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {member.email !== SUPER_ADMIN_EMAIL && (
                              <button
                                type="button"
                                onClick={() => handleRemove(member.id, member.email)}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50"
                                title="Remove Member"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Activity Logs Table */}
      {activeTab === 'logs' && (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider text-[10px] font-sans">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Member Email</th>
                <th className="px-4 py-3">Wing</th>
                <th className="px-4 py-3">Action Type</th>
                <th className="px-4 py-3">Target & Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[11px]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-sans">
                    {language === 'bn' ? 'কোনো অডিট লগ পাওয়া যায়নি।' : 'No activity logs found.'}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-2.5 text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-800">
                      {log.email}
                    </td>
                    <td className="px-4 py-2.5 text-amber-800 font-sans font-semibold">
                      {log.wing}
                    </td>
                    <td className="px-4 py-2.5 text-indigo-700 font-bold">
                      {log.actionType}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      <span className="font-semibold text-slate-900">{log.targetLabel}</span>
                      {log.details && <span className="text-slate-400 ml-1.5 font-sans">({log.details})</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
