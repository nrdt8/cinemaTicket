import * as XLSX from 'xlsx';

function formatDateRu(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

function formatTimeRu(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

function buildRows(sessions) {
    return sessions.map((s) => {
        const price = Number(s.price) || 0;
        const sold = Number(s.sold_tickets) || 0;
        return {
            id: s.session_id,
            movie: s.movie_title || '—',
            hall: s.hall_name || '—',
            hallType: s.hall_type || '2D',
            date: formatDateRu(s.start_time),
            time: `${formatTimeRu(s.start_time)} — ${formatTimeRu(s.end_time)}`,
            price,
            sold,
            revenue: price * sold,
        };
    });
}

export function exportSessionsToExcel(sessions, filterLabel = 'Все даты') {
    const rows = buildRows(sessions);
    const totalSold = rows.reduce((acc, r) => acc + r.sold, 0);
    const totalRevenue = rows.reduce((acc, r) => acc + r.revenue, 0);

    const sheetData = rows.map((r) => ({
        'ID сеанса': r.id,
        'Фильм': r.movie,
        'Зал': r.hall,
        'Формат': r.hallType,
        'Дата': r.date,
        'Время': r.time,
        'Цена билета (₽)': r.price,
        'Продано билетов': r.sold,
        'Выручка (₽)': r.revenue,
    }));

    sheetData.push({
        'ID сеанса': 'ИТОГО',
        'Фильм': `Сеансов: ${rows.length}`,
        'Зал': '',
        'Формат': '',
        'Дата': `Фильтр: ${filterLabel}`,
        'Время': '',
        'Цена билета (₽)': '',
        'Продано билетов': totalSold,
        'Выручка (₽)': totalRevenue,
    });

    const worksheet = XLSX.utils.json_to_sheet(sheetData);
    worksheet['!cols'] = [
        { wch: 10 },
        { wch: 30 },
        { wch: 18 },
        { wch: 10 },
        { wch: 14 },
        { wch: 16 },
        { wch: 16 },
        { wch: 16 },
        { wch: 15 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Сеансы');

    const today = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `report_sessions_${today}.xlsx`);
}

export function exportSessionsToPdf(sessions, filterLabel = 'Все даты') {
    const rows = buildRows(sessions);
    const totalSold = rows.reduce((acc, r) => acc + r.sold, 0);
    const totalRevenue = rows.reduce((acc, r) => acc + r.revenue, 0);
    const generatedAt = new Date().toLocaleString('ru-RU');

    const tableRowsHtml = rows
        .map(
            (r) => `
            <tr>
                <td>#${r.id}</td>
                <td>${r.movie}</td>
                <td>${r.hall} (${r.hallType})</td>
                <td>${r.date}</td>
                <td>${r.time}</td>
                <td class="num">${r.price} ₽</td>
                <td class="num">${r.sold}</td>
                <td class="num">${r.revenue} ₽</td>
            </tr>
        `
        )
        .join('');

    const printWindow = window.open('', '_blank', 'width=960,height=700');
    if (!printWindow) return;

    printWindow.document.write(`
        <!doctype html>
        <html lang="ru">
        <head>
            <meta charset="UTF-8" />
            <title>Отчёт по сеансам</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    color: #0f172a;
                    margin: 24px;
                }
                h1 {
                    margin: 0 0 6px;
                    font-size: 20px;
                }
                .meta {
                    color: #475569;
                    font-size: 13px;
                    margin-bottom: 16px;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 12px;
                }
                th, td {
                    border: 1px solid #cbd5e1;
                    padding: 7px 9px;
                    text-align: left;
                }
                th {
                    background: #f1f5f9;
                    font-weight: 700;
                }
                .num {
                    text-align: right;
                    white-space: nowrap;
                }
                tfoot td {
                    background: #f8fafc;
                    font-weight: 700;
                }
                @media print {
                    body { margin: 10px; }
                }
            </style>
        </head>
        <body>
            <h1>Отчёт по сеансам кинотеатра</h1>
            <div class="meta">
                Сформирован: ${generatedAt} • Фильтр: ${filterLabel} • Сеансов: ${rows.length}
            </div>
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Фильм</th>
                        <th>Зал</th>
                        <th>Дата</th>
                        <th>Время</th>
                        <th class="num">Цена</th>
                        <th class="num">Билетов</th>
                        <th class="num">Выручка</th>
                    </tr>
                </thead>
                <tbody>
                    ${tableRowsHtml}
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="6">Итого</td>
                        <td class="num">${totalSold}</td>
                        <td class="num">${totalRevenue} ₽</td>
                    </tr>
                </tfoot>
            </table>
            <script>
                window.onload = function () {
                    window.print();
                };
            </script>
        </body>
        </html>
    `);

    printWindow.document.close();
}