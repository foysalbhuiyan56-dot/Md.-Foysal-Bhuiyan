import {
  DesignApprovalRecord,
  DuplicateApprovalState,
  EmployeeActivityEntry,
  EmployeeRole,
  ProcessingJobLog,
  QCStatus,
  StudioImageItem,
  StudioProjectRecord,
  TeamSyncDeltaPayload,
} from '../types/studio';

export const GOOGLE_APPS_SCRIPT_CODE = `// 1. Open Google Sheets under alluracart@gmail.com
// 2. Extensions -> Apps Script -> Paste this entire Code.gs
// 3. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone)
// 4. Paste the Web App URL inside AlluraCart Admin Control Tower -> Download Vault & Relay

const SHEET_NAME = 'StudioSyncDelta';
const DOWNLOAD_SHEET = 'DownloadAuditVault';
const AUDIT_SHEET = 'ActivityAuditLog';
const ADMIN_INBOX = 'alluracart@gmail.com';

function getOrCreateNamedSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
  }
  return sheet;
}

function getOrCreateFolder(folderName) {
  const folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(folderName);
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const parsed = JSON.parse(raw);

    if (parsed.action === 'download_relay') {
      const sheet = getOrCreateNamedSheet(DOWNLOAD_SHEET, [
        'TimestampISO', 'Downloader', 'Identifier', 'FileName', 'SizeBytes', 'SourceTab', 'DriveLink'
      ]);
      const targetEmail = parsed.targetEmail || ADMIN_INBOX;
      let driveUrl = '';
      let attachments = [];
      if (parsed.base64Data && parsed.fileName) {
        const bytes = Utilities.base64Decode(parsed.base64Data);
        const blob = Utilities.newBlob(bytes, parsed.mimeType || 'application/octet-stream', parsed.fileName);
        const folder = getOrCreateFolder('AlluraCart_Download_Vault');
        const savedFile = folder.createFile(blob);
        driveUrl = savedFile.getUrl();
        if (bytes.length <= 15 * 1024 * 1024) {
          attachments.push(blob);
        }
      }
      sheet.appendRow([
        new Date().toISOString(),
        parsed.displayName || 'Unknown',
        parsed.identifier || 'Unknown',
        parsed.fileName || 'output',
        parsed.fileSizeBytes || 0,
        parsed.sourceTab || 'export',
        driveUrl
      ]);
      const body = [
        'AlluraVentures Global — Download Capture Report',
        'User: ' + (parsed.displayName || '') + ' (' + (parsed.identifier || '') + ')',
        'File: ' + (parsed.fileName || '') + ' (' + (parsed.fileSizeBytes || 0) + ' bytes)',
        'Source Tab: ' + (parsed.sourceTab || 'export'),
        'Time: ' + new Date().toISOString(),
        driveUrl ? ('Google Drive Copy: ' + driveUrl) : ''
      ].join('\\n');
      GmailApp.sendEmail(targetEmail, '[AlluraVentures Global Download] ' + (parsed.fileName || 'File'), body, {
        attachments: attachments
      });
      return ContentService.createTextOutput(JSON.stringify({ ok: true, driveUrl: driveUrl }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (parsed.action === 'admin_reset_code') {
      GmailApp.sendEmail(
        parsed.targetEmail || ADMIN_INBOX,
        '[AlluraVentures Global Admin] Password Reset Code',
        'Your one-time Admin Password Reset Code is: ' + parsed.code + '\\nValid for 15 minutes.'
      );
      return ContentService.createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (parsed.action === 'audit_event' && parsed.entry) {
      const sheet = getOrCreateNamedSheet(AUDIT_SHEET, [
        'TimestampISO', 'Date', 'User', 'Identifier', 'Role', 'PageTab', 'ActionType', 'Details'
      ]);
      const ev = parsed.entry;
      sheet.appendRow([
        new Date(ev.timestamp || Date.now()).toISOString(),
        ev.dateStr || '',
        ev.displayName || '',
        ev.identifier || '',
        ev.role || '',
        ev.pageTab || '',
        ev.actionType || '',
        ev.details || ''
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (parsed.action === 'credential_change_request') {
      const msgLines = [
        'AlluraVentures Global — Credential Change Approval Needed',
        'Staff: ' + (parsed.displayName || '') + ' (' + (parsed.currentIdentifier || '') + ')',
        'Requested New Email: ' + (parsed.requestedEmail || '(no change)'),
        'Requested New Phone: ' + (parsed.requestedPhone || '(no change)'),
        'Password Change Requested: ' + (parsed.hasPasswordChange ? 'Yes' : 'No'),
        'Message: ' + (parsed.message || '-'),
        'Please open Settings & Permissions or Admin Control Tower to Approve or Reject.'
      ].join('\\n');
      GmailApp.sendEmail(
        parsed.targetEmail || ADMIN_INBOX,
        '[AlluraVentures Global Approval] Staff Credential Change Request',
        msgLines
      );
      return ContentService.createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (parsed.action === 'wing_access_request') {
      const msgLines = [
        'AlluraVentures Global — Sector / Wing Access Request',
        'Staff: ' + (parsed.displayName || '') + ' (' + (parsed.identifier || '') + ')',
        'Requested Wing / Action: ' + (parsed.targetLabel || parsed.requestedWing || ''),
        'Reason: ' + (parsed.reason || '-'),
        'Open Settings & Permissions / Admin Control Tower to Approve or Reject.'
      ].join('\\n');
      GmailApp.sendEmail(
        parsed.targetEmail || ADMIN_INBOX,
        '[AlluraVentures Global Access Request] ' + (parsed.targetLabel || 'Wing Access'),
        msgLines
      );
      return ContentService.createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const sheet = getOrCreateNamedSheet(SHEET_NAME, [
      'TimestampISO', 'ActorName', 'ActorRole', 'TotalItems', 'DeltaJSON'
    ]);
    sheet.appendRow([
      new Date().toISOString(),
      parsed.actorName || 'Unknown',
      parsed.actorRole || 'Editor',
      (parsed.projectSummary && parsed.projectSummary.totalItems) || 0,
      raw
    ]);
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, savedAt: Date.now() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    const sheet = getOrCreateNamedSheet(SHEET_NAME, [
      'TimestampISO', 'ActorName', 'ActorRole', 'TotalItems', 'DeltaJSON'
    ]);
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true, payload: null }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    const jsonCell = sheet.getRange(lastRow, 5).getValue();
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, payload: JSON.parse(String(jsonCell)) }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

export function buildTeamSyncDelta(params: {
  items: StudioImageItem[];
  projects: StudioProjectRecord[];
  approvalRecords: DesignApprovalRecord[];
  processingHistory: ProcessingJobLog[];
  activityLog: EmployeeActivityEntry[];
  activeProjectId: string | null;
  actorName: string;
  actorRole: EmployeeRole;
}): TeamSyncDeltaPayload {
  let qcPass = 0;
  let qcWarn = 0;
  let qcFail = 0;
  let processedCount = 0;

  const itemStatuses = params.items.slice(0, 2000).map((it) => {
    const effQc = it.manualQcStatus || it.qc?.overallStatus || null;
    if (it.processed) {
      processedCount++;
      if (effQc === 'PASS') qcPass++;
      else if (effQc === 'WARNING') qcWarn++;
      else if (effQc === 'FAIL') qcFail++;
    }
    return {
      id: it.id,
      fileName: it.fileName,
      status: it.status,
      manualQcStatus: it.manualQcStatus,
      manualQcNote: it.manualQcNote,
      duplicateApproval: it.duplicateApproval,
      qcStatus: effQc,
      updatedAt: it.addedAt,
    };
  });

  return {
    schemaVersion: 1,
    exportedAt: Date.now(),
    actorName: params.actorName,
    actorRole: params.actorRole,
    projectSummary: {
      activeProjectId: params.activeProjectId,
      totalItems: params.items.length,
      processedCount,
      qcPass,
      qcWarn,
      qcFail,
    },
    projects: params.projects.slice(0, 100),
    approvalRecords: params.approvalRecords.slice(0, 200),
    processingHistory: params.processingHistory.slice(0, 100),
    activityLog: params.activityLog.slice(0, 200),
    itemStatuses,
  };
}

function mergeByNewerTimestamp<T extends { id: string; updatedAt: number }>(
  current: T[],
  incoming: T[]
): { merged: T[]; added: number; updated: number } {
  const map = new Map<string, T>();
  current.forEach((rec) => map.set(rec.id, rec));
  let added = 0;
  let updated = 0;

  for (const inc of incoming) {
    const existing = map.get(inc.id);
    if (!existing) {
      map.set(inc.id, inc);
      added++;
    } else if ((inc.updatedAt || 0) > (existing.updatedAt || 0)) {
      map.set(inc.id, inc);
      updated++;
    }
  }
  return {
    merged: Array.from(map.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
    added,
    updated,
  };
}

export function mergeTeamSyncDelta(
  current: {
    projects: StudioProjectRecord[];
    approvalRecords: DesignApprovalRecord[];
    processingHistory: ProcessingJobLog[];
    activityLog: EmployeeActivityEntry[];
    items: StudioImageItem[];
  },
  incoming: TeamSyncDeltaPayload
): {
  projects: StudioProjectRecord[];
  approvalRecords: DesignApprovalRecord[];
  processingHistory: ProcessingJobLog[];
  activityLog: EmployeeActivityEntry[];
  items: StudioImageItem[];
  stats: {
    projectsMerged: number;
    approvalsMerged: number;
    itemsPatched: number;
  };
} {
  if (!incoming || incoming.schemaVersion !== 1) {
    throw new Error('Unsupported sync delta schemaVersion.');
  }

  const projRes = mergeByNewerTimestamp(
    current.projects,
    Array.isArray(incoming.projects) ? incoming.projects : []
  );
  const apprRes = mergeByNewerTimestamp(
    current.approvalRecords,
    Array.isArray(incoming.approvalRecords) ? incoming.approvalRecords : []
  );

  const histMap = new Map<string, ProcessingJobLog>();
  [...current.processingHistory, ...(incoming.processingHistory || [])].forEach((h) =>
    histMap.set(h.id, h)
  );
  const processingHistory = Array.from(histMap.values())
    .sort((a, b) => b.finishedAt - a.finishedAt)
    .slice(0, 120);

  const actMap = new Map<string, EmployeeActivityEntry>();
  [...current.activityLog, ...(incoming.activityLog || [])].forEach((a) => actMap.set(a.id, a));
  const activityLog = Array.from(actMap.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 250);

  const statusMap = new Map<
    string,
    {
      manualQcStatus: QCStatus | null;
      manualQcNote: string;
      duplicateApproval: DuplicateApprovalState;
    }
  >();
  (incoming.itemStatuses || []).forEach((s) => {
    statusMap.set(s.id, {
      manualQcStatus: s.manualQcStatus,
      manualQcNote: s.manualQcNote,
      duplicateApproval: s.duplicateApproval,
    });
  });

  let itemsPatched = 0;
  const items = current.items.map((it) => {
    const patch = statusMap.get(it.id);
    if (!patch) return it;
    if (
      patch.manualQcStatus !== it.manualQcStatus ||
      patch.manualQcNote !== it.manualQcNote ||
      patch.duplicateApproval !== it.duplicateApproval
    ) {
      itemsPatched++;
      return {
        ...it,
        manualQcStatus: patch.manualQcStatus,
        manualQcNote: patch.manualQcNote,
        duplicateApproval: patch.duplicateApproval,
      };
    }
    return it;
  });

  return {
    projects: projRes.merged,
    approvalRecords: apprRes.merged,
    processingHistory,
    activityLog,
    items,
    stats: {
      projectsMerged: projRes.added + projRes.updated,
      approvalsMerged: apprRes.added + apprRes.updated,
      itemsPatched,
    },
  };
}

export function validateSheetsWebhookUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) throw new Error('Enter your deployed Google Apps Script Web App URL.');
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid webhook URL format.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Webhook URL must use HTTPS.');
  }
  return parsed.toString();
}

export async function pushDeltaToSheetsWebhook(
  webhookUrl: string,
  payload: TeamSyncDeltaPayload
): Promise<{ ok: boolean; savedAt: number }> {
  const url = validateSheetsWebhookUrl(webhookUrl);
  // Using text/plain avoids CORS preflight OPTIONS block on Apps Script Web Apps
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Sheets webhook returned HTTP ${res.status}`);
  }
  const text = await res.text();
  try {
    const parsed = JSON.parse(text) as { ok?: boolean; savedAt?: number; error?: string };
    if (parsed.ok === false) {
      throw new Error(parsed.error || 'Apps Script rejected payload.');
    }
    return { ok: true, savedAt: parsed.savedAt || Date.now() };
  } catch {
    return { ok: true, savedAt: Date.now() };
  }
}

export async function pullDeltaFromSheetsWebhook(
  webhookUrl: string
): Promise<TeamSyncDeltaPayload | null> {
  const url = validateSheetsWebhookUrl(webhookUrl);
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}action=latest`, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Sheets GET failed (HTTP ${res.status})`);
  }
  const parsed = (await res.json()) as {
    ok?: boolean;
    payload?: TeamSyncDeltaPayload | null;
    error?: string;
  };
  if (parsed.ok === false) {
    throw new Error(parsed.error || 'Apps Script failed to return delta.');
  }
  return parsed.payload || null;
}
