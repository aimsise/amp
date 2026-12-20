// Reports table: builds the rows shown on the reports page.
export const COLUMNS = [
  { key: 'id', label: 'ID' },
  { key: 'title', label: 'Title' },
  { key: 'owner', label: 'Owner' },
  { key: 'total', label: 'Total' },
];

export function filterReports(reports, { owner } = {}) {
  return owner ? reports.filter((r) => r.owner === owner) : reports;
}

export function renderReportsTable(reports) {
  const head = '<tr>' + COLUMNS.map((c) => `<th>${c.label}</th>`).join('') + '</tr>';
  const body = reports
    .map((r) => '<tr>' + COLUMNS.map((c) => `<td>${escapeHtml(String(r[c.key]))}</td>`).join('') + '</tr>')
    .join('');
  return `<table>${head}${body}</table>`;
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
