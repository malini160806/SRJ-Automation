import { jsPDF } from 'jspdf';
import type { AdminCandidateDetailResponse } from '../types.js';

const PAGE_WIDTH = 210;
const MARGIN = 15;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

async function loadImageForPdf(
  url: string,
): Promise<{ dataUrl: string; widthMm: number; heightMm: number } | null> {
  try {
    const img = new Image();
    const loaded = new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('image failed to load'));
    });
    img.src = url;
    await loaded;

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

    const maxWidthMm = CONTENT_WIDTH;
    const maxHeightMm = 90;
    const aspect = img.naturalWidth / img.naturalHeight;
    let widthMm = maxWidthMm;
    let heightMm = widthMm / aspect;
    if (heightMm > maxHeightMm) {
      heightMm = maxHeightMm;
      widthMm = heightMm * aspect;
    }
    return { dataUrl, widthMm, heightMm };
  } catch {
    return null;
  }
}

export async function generateAnswerSheetPdf(detail: AdminCandidateDetailResponse) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = MARGIN;

  const ensureSpace = (needed: number) => {
    if (y + needed > 285) {
      doc.addPage();
      y = MARGIN;
    }
  };

  const heading = (text: string) => {
    ensureSpace(10);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(text, MARGIN, y);
    y += 7;
    doc.setDrawColor(200);
    doc.line(MARGIN, y - 2, PAGE_WIDTH - MARGIN, y - 2);
  };

  const field = (label: string, value: string) => {
    ensureSpace(6);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, MARGIN, y);
    doc.setFont('helvetica', 'normal');
    doc.text(value || '-', MARGIN + 45, y);
    y += 6;
  };

  const paragraph = (text: string, fontSize = 10) => {
    doc.setFontSize(fontSize);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(text || '-', CONTENT_WIDTH);
    for (const line of lines) {
      ensureSpace(5.5);
      doc.text(line, MARGIN, y);
      y += 5.5;
    }
  };

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Candidate Interview Answer Sheet', MARGIN, y);
  y += 10;

  heading('Candidate Information');
  y += 3;
  field('Full Name', detail.candidate.fullName);
  field('Registration Number', detail.candidate.registrationNumber);
  field('Mobile Number', detail.candidate.mobileNumber);
  field('Email ID', detail.candidate.email);
  field('Department', detail.candidate.department);
  field('Interview ID', detail.candidate.interviewId);
  y += 4;

  heading('Interview Summary');
  y += 3;
  field('Interview Title', detail.session?.interviewTitle ?? '-');
  field('Status', detail.session?.status ?? 'not_started');
  field('Started At', formatDate(detail.session?.startedAt));
  field('Completed At', formatDate(detail.session?.completedAt));
  if (detail.session?.terminationReason) {
    field('Termination Reason', detail.session.terminationReason);
  }
  y += 4;

  heading('Interview Answers');
  y += 3;
  if (detail.answers.length === 0) {
    paragraph('No answers submitted.');
  } else {
    for (const answer of detail.answers) {
      ensureSpace(8);
      doc.setFontSize(10.5);
      doc.setFont('helvetica', 'bold');
      doc.text(`Q${answer.questionOrder}. ${answer.questionText}`, MARGIN, y);
      y += 5.5;
      if (answer.questionImageUrl) {
        const image = await loadImageForPdf(answer.questionImageUrl);
        if (image) {
          ensureSpace(image.heightMm + 4);
          doc.addImage(image.dataUrl, 'JPEG', MARGIN, y, image.widthMm, image.heightMm);
          y += image.heightMm + 4;
        }
      }
      paragraph(`Answer: ${answer.answerText ?? '(no answer provided)'}`);
      paragraph(
        `Time taken: ${answer.timeTakenSeconds}s   |   Status: ${answer.submissionStatus}   |   Submitted: ${formatDate(answer.submittedAt)}`,
        9,
      );
      y += 3;
    }
  }

  heading('Monitoring Summary');
  y += 3;
  const m = detail.monitoringSummary;
  field('Tab Switch Incidents', String(m.tabSwitchIncidents));
  field('Fullscreen Exit Incidents', String(m.fullscreenExitIncidents));
  field('Window Blur Incidents', String(m.windowBlurIncidents));
  field('Copy Attempts', String(m.copyAttempts));
  field('Paste Attempts', String(m.pasteAttempts));
  field('Right-Click Attempts', String(m.rightClickAttempts));
  field('No-Face Incidents', String(m.noFaceIncidents));
  field('Multiple-Face Incidents', String(m.multipleFaceIncidents));
  field('Out-of-Frame Incidents', String(m.outOfFrameIncidents));
  field('Restricted Object Incidents', String(m.phoneDetectedIncidents));
  field('Total Violations', String(m.totalViolations));

  doc.save(`${detail.candidate.registrationNumber}-answer-sheet.pdf`);
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '-';
  return new Date(value).toLocaleString();
}
