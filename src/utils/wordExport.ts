import {
  Document, Packer, Paragraph, Table, TableRow, TableCell,
  TextRun, AlignmentType, WidthType, BorderStyle,
  ShadingType, convertInchesToTwip, TableLayoutType,
  VerticalAlign
} from 'docx';

const BLUE = '1E40AF';
const LIGHT_GRAY = 'F1F5F9';
const DARK = '1E293B';
const GRAY = '64748B';
const WHITE = 'FFFFFF';

function countAnswers(filtered: any[], qId: string, opts?: string[]) {
  const answers = filtered.map((s: any) => s.answers[qId]).filter(Boolean);
  if (!opts) return answers.length;
  return opts.map((opt: string) => ({
    label: opt,
    count: answers.filter((a: any) => Array.isArray(a) ? a.includes(opt) : a === opt).length
  }));
}

function pct(a: number, b: number) {
  if (b === 0) return '0%';
  return Math.round(a / b * 1000 / 10) + '%';
}

export async function generateWordReport(survey: any, subs: any[], campaigns: any[]) {
  const filtered = subs;
  const total = filtered.length;
  const companyCount = new Set(filtered.map((s: any) => s.companyName)).size;
  const q5set = new Set(['已安装（年发电量约：___）', '正在建设', '有计划']);
  const q6set = new Set(['已安装（容量约：___）', '正在建设', '有计划']);
  const q8set = new Set(['有核算需求', '已统计碳排放']);

  const stats = [
    { label: '参与企业数', value: companyCount },
    { label: '有效样本总数', value: total },
    { label: '有光伏意愿', value: filtered.filter((s: any) => q5set.has(s.answers['q5'] as string || '')).length },
    { label: '有储能意愿', value: filtered.filter((s: any) => q6set.has(s.answers['q6'] as string || '')).length },
    { label: '有碳管理需求', value: filtered.filter((s: any) => q8set.has(s.answers['q8'] as string || '')).length },
  ];

  const parts: any[] = [];

  // Title
  parts.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
    children: [new TextRun({ text: '飞鸽企业调研问卷', bold: true, size: 48, color: BLUE, font: '微软雅黑' })],
  }));
  parts.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 300 },
    children: [new TextRun({
      text: '数据分析报告  |  生成时间：' + new Date().toLocaleString('zh-CN') + '  |  样本量：' + total + '份',
      size: 20, color: GRAY, font: '微软雅黑'
    })],
  }));
  parts.push(new Paragraph({
    border: { bottom: { color: BLUE, size: 8, style: BorderStyle.SINGLE, space: 4 } },
    spacing: { after: 300 },
    children: [],
  }));

  // Section header
  parts.push(new Paragraph({
    spacing: { before: 200, after: 200 },
    children: [new TextRun({ text: '一、核心数据概览', bold: true, size: 28, color: BLUE, font: '微软雅黑' })],
  }));

  // Stats table (2 cols: number + label)
  const statRows: any[] = stats.map((s: any) =>
    new TableRow({
      children: [
        new TableCell({
          width: { size: 20, type: WidthType.PERCENTAGE },
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: String(s.value), bold: true, size: 52, color: BLUE, font: '微软雅黑' })],
          })],
        }),
        new TableCell({
          width: { size: 30, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [new TextRun({ text: s.label, size: 24, color: DARK, font: '微软雅黑' })],
          })],
        }),
      ],
    })
  );
  parts.push(new Table({
    width: { size: 60, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: statRows,
  }));
  parts.push(new Paragraph({ spacing: { after: 200 }, children: [] }));

  // Section 2 header
  parts.push(new Paragraph({
    spacing: { before: 400, after: 200 },
    children: [new TextRun({ text: '二、各题目统计详情', bold: true, size: 28, color: BLUE, font: '微软雅黑' })],
  }));

  // Question blocks
  for (let qi = 0; qi < survey.questions.length; qi++) {
    const q = survey.questions[qi];
    if (q.type === 'text') continue;
    const opts = q.options || [];
    const counts = countAnswers(filtered, q.id, opts) as { label: string; count: number }[];
    const totalQ = counts.reduce((s: number, c: any) => s + c.count, 0);

    parts.push(new Paragraph({
      spacing: { before: 300, after: 100 },
      children: [new TextRun({ text: 'Q' + (qi + 1) + '、' + q.text, bold: true, size: 24, color: DARK, font: '微软雅黑' })],
    }));

    const colHeaders = ['选项', '人数', '占比', '分布'].map((h: string) =>
      new TableCell({
        shading: { type: ShadingType.SOLID, color: BLUE, fill: BLUE },
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: h, bold: true, size: 22, color: WHITE, font: '微软雅黑' })],
        })],
      })
    );

    const dataRows = counts.map((c: any, ci: number) => {
      const barLen = totalQ > 0 ? Math.max(1, Math.round(c.count / totalQ * 25)) : 0;
      const barStr = '\u2588'.repeat(barLen);
      const fillColor = ci % 2 === 0 ? LIGHT_GRAY : WHITE;
      return new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.SOLID, color: fillColor, fill: fillColor },
            children: [new Paragraph({ children: [new TextRun({ text: c.label, size: 20, color: DARK, font: '微软雅黑' })] })],
          }),
          new TableCell({
            shading: { type: ShadingType.SOLID, color: fillColor, fill: fillColor },
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(c.count) + '人', size: 20, color: DARK, font: '微软雅黑' })] })],
          }),
          new TableCell({
            shading: { type: ShadingType.SOLID, color: fillColor, fill: fillColor },
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: pct(c.count, totalQ), bold: true, size: 20, color: BLUE, font: '微软雅黑' })] })],
          }),
          new TableCell({
            shading: { type: ShadingType.SOLID, color: fillColor, fill: fillColor },
            children: [new Paragraph({ alignment: AlignmentType.LEFT, children: [new TextRun({ text: barStr, size: 20, color: BLUE, font: 'Consolas' })] })],
          }),
        ],
      });
    });

    parts.push(new Table({
      width: { size: 90, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [new TableRow({ tableHeader: true, children: colHeaders }), ...dataRows],
    }));
    parts.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
  }

  // Section 3 header
  parts.push(new Paragraph({
    spacing: { before: 500, after: 200 },
    children: [new TextRun({ text: '三、企业联系信息汇总', bold: true, size: 28, color: BLUE, font: '微软雅黑' })],
  }));
  parts.push(new Paragraph({
    spacing: { after: 200 },
    children: [new TextRun({ text: '以下为企业接口人信息，请安排专人跟进联系。', size: 20, color: GRAY, font: '微软雅黑', italics: true })],
  }));

  const contactHdrs = ['企业名称', '姓名', '职位', '电话', '意向方向', '提交时间'].map((h: string) =>
    new TableCell({
      shading: { type: ShadingType.SOLID, color: BLUE, fill: BLUE },
      children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, size: 20, color: WHITE, font: '微软雅黑' })] })],
    })
  );

  const contactDataRows = filtered.map((s: any, i: number) => {
    const interest = Array.isArray(s.answers['q10'])
      ? (s.answers['q10'] as string[]).join('；')
      : ((s.answers['q10'] as string) || '');
    const fillColor = i % 2 === 0 ? LIGHT_GRAY : WHITE;
    const cells = [s.companyName, s.contact.name, s.contact.position, s.contact.phone, interest, new Date(s.submittedAt).toLocaleString('zh-CN')];
    return new TableRow({
      children: cells.map((cell: string) =>
        new TableCell({
          shading: { type: ShadingType.SOLID, color: fillColor, fill: fillColor },
          children: [new Paragraph({ children: [new TextRun({ text: cell, size: 18, color: DARK, font: '微软雅黑' })] })],
        })
      ),
    });
  });

  parts.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [new TableRow({ tableHeader: true, children: contactHdrs }), ...contactDataRows],
  }));

  // Footer
  parts.push(new Paragraph({
    spacing: { before: 800 },
    border: { top: { color: 'CBD5E1', size: 4, style: BorderStyle.SINGLE, space: 4 } },
    alignment: AlignmentType.CENTER,
    children: [new TextRun({
      text: '本报告由 飞鸽调研管理系统 自动生成  |  ' + new Date().toLocaleDateString('zh-CN') + '  |  数据来源：' + (campaigns[0]?.name || '—'),
      size: 18, color: GRAY, font: '微软雅黑'
    })],
  }));

  const doc = new Document({
    creator: '飞鸽调研管理系统',
    title: '飞鸽企业调研问卷分析报告',
    sections: [{
      properties: {
        page: {
          margin: {
            top: convertInchesToTwip(1),
            right: convertInchesToTwip(1),
            bottom: convertInchesToTwip(1),
            left: convertInchesToTwip(1),
          },
        },
      },
      children: parts,
    }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = '能源调研分析报告_' + new Date().toLocaleDateString('zh-CN').replace(/\//g, '-') + '.docx';
  a.click();
  URL.revokeObjectURL(url);
}
