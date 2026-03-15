import * as XLSX from 'xlsx';

export const exportToExcel = (filename: string, headers: string[], data: any[][]) => {
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Resultados");
    XLSX.writeFile(workbook, `${filename}.xlsx`);
};
