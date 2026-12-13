import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import ExcelJS from 'exceljs';
import { JwtAuthGuard } from '../admin-auth/jwt-auth.guard.js';
import { AdminService } from './admin.service.js';
import { ListCandidatesQueryDto } from './dto/list-candidates-query.dto.js';

const EXPORT_COLUMNS: Array<{ header: string; key: string }> = [
  { header: 'Interview ID', key: 'interviewId' },
  { header: 'Full Name', key: 'fullName' },
  { header: 'Registration Number', key: 'registrationNumber' },
  { header: 'Mobile Number', key: 'mobileNumber' },
  { header: 'Email', key: 'email' },
  { header: 'Department', key: 'department' },
  { header: 'Session Status', key: 'sessionStatus' },
  { header: 'Total Violations', key: 'totalViolations' },
  { header: 'Question #', key: 'questionOrder' },
  { header: 'Question', key: 'questionText' },
  { header: 'Answer', key: 'answerText' },
  { header: 'Time Taken (s)', key: 'timeTakenSeconds' },
  { header: 'Submission Status', key: 'submissionStatus' },
  { header: 'Submitted At', key: 'submittedAt' },
];

@Controller('admin')
@UseGuards(JwtAuthGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('candidates')
  listCandidates(@Query() query: ListCandidatesQueryDto) {
    return this.adminService.listCandidates(query);
  }

  @Get('candidates/:id')
  getCandidate(@Param('id') id: string) {
    return this.adminService.getCandidateDetail(id);
  }

  @Get('stats')
  getStats() {
    return this.adminService.getStats();
  }

  @Get('export/csv')
  async exportCsv(@Res() res: Response) {
    const rows = await this.adminService.getExportRows();

    const header = EXPORT_COLUMNS.map((c) => csvEscape(c.header)).join(',');
    const lines = rows.map((row) =>
      EXPORT_COLUMNS.map((c) => csvEscape(String(row[c.key] ?? ''))).join(','),
    );
    const csv = [header, ...lines].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="candidate-answers.csv"');
    res.send(csv);
  }

  @Get('export/excel')
  async exportExcel(@Res() res: Response) {
    const rows = await this.adminService.getExportRows();

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Candidate Answers');
    sheet.columns = EXPORT_COLUMNS.map((c) => ({ header: c.header, key: c.key, width: 22 }));
    sheet.getRow(1).font = { bold: true };
    rows.forEach((row) => sheet.addRow(row));

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="candidate-answers.xlsx"');
    res.send(Buffer.from(buffer));
  }
}

function csvEscape(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
