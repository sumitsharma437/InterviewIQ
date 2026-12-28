import { useState } from 'react'
import { Activity, Download, ListChecks, Sparkles } from 'lucide-react'
import { buildStyles, CircularProgressbar } from 'react-circular-progressbar'
import 'react-circular-progressbar/dist/styles.css'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState, Notice, PageHeading, Spinner } from './ui'

export default function Step3Report({ report }) {
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const {
    finalScore = 0,
    confidence = 0,
    communication = 0,
    correctness = 0,
    questionWiseScore = [],
  } = report

  const questionScoreData = questionWiseScore.map((item, index) => ({
    name: 'Q' + (index + 1),
    score: item.score || 0,
  }))
  const skills = [
    { label: 'Confidence', value: confidence },
    { label: 'Communication', value: communication },
    { label: 'Correctness', value: correctness },
  ]

  let performanceText
  let shortTagline
  if (finalScore >= 8) {
    performanceText = 'Ready for job opportunities.'
    shortTagline = 'Excellent clarity and structured responses.'
  } else if (finalScore >= 5) {
    performanceText = 'Needs minor improvement before interviews.'
    shortTagline = 'Good foundation, refine articulation.'
  } else {
    performanceText = 'Significant improvement required.'
    shortTagline = 'Work on clarity and confidence.'
  }

  const downloadPDF = (jsPDF, autoTable) => {
  const doc = new jsPDF("p", "mm", "a4");

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;

  let currentY = 25;

  // ================= TITLE =================
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(81, 69, 219);
  doc.text("AI Interview Performance Report", pageWidth / 2, currentY, {
    align: "center",
  });

  currentY += 5;

  // underline
  doc.setDrawColor(81, 69, 219);
  doc.line(margin, currentY + 2, pageWidth - margin, currentY + 2);

  currentY += 15;

  // ================= FINAL SCORE BOX =================
  doc.setFillColor(241, 239, 255);
  doc.roundedRect(margin, currentY, contentWidth, 20, 4, 4, "F");

  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text(
    `Final Score: ${finalScore}/10`,
    pageWidth / 2,
    currentY + 12,
    { align: "center" }
  );

  currentY += 30;

  // ================= SKILLS BOX =================
  doc.setFillColor(248, 249, 254);
  doc.roundedRect(margin, currentY, contentWidth, 30, 4, 4, "F");

  doc.setFontSize(12);

  doc.text(`Confidence: ${confidence}`, margin + 10, currentY + 10);
  doc.text(`Communication: ${communication}`, margin + 10, currentY + 18);
  doc.text(`Correctness: ${correctness}`, margin + 10, currentY + 26);

  currentY += 45;

  // ================= ADVICE =================
  let advice = "";

  if (finalScore >= 8) {
    advice =
      "Excellent performance. Maintain confidence and structure. Continue refining clarity and supporting answers with strong real-world examples.";
  } else if (finalScore >= 5) {
    advice =
      "Good foundation shown. Improve clarity and structure. Practice delivering concise, confident answers with stronger supporting examples.";
  } else {
    advice =
      "Significant improvement required. Focus on structured thinking, clarity, and confident delivery. Practice answering aloud regularly.";
  }

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(220);
  doc.roundedRect(margin, currentY, contentWidth, 35, 4, 4);

  doc.setFont("helvetica", "bold");
  doc.text("Professional Advice", margin + 10, currentY + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  const splitAdvice = doc.splitTextToSize(advice, contentWidth - 20);
  doc.text(splitAdvice, margin + 10, currentY + 20);

  currentY += 50;

  // ================= QUESTION TABLE =================
  autoTable(doc, {
  startY: currentY,
  margin: { left: margin, right: margin },
  head: [["#", "Question", "Score", "Feedback"]],
  body: questionWiseScore.map((q, i) => [
    `${i + 1}`,
    q.question,
    `${q.score}/10`,
    q.feedback,
  ]),
  styles: {
    fontSize: 9,
    cellPadding: 5,
    valign: "top",
  },
  headStyles: {
    fillColor: [81, 69, 219],
    textColor: 255,
    halign: "center",
  },
  columnStyles: {
    0: { cellWidth: 10, halign: "center" }, // index
    1: { cellWidth: 55 }, // question
    2: { cellWidth: 20, halign: "center" }, // score
    3: { cellWidth: "auto" }, // feedback
  },
  alternateRowStyles: {
    fillColor: [248, 249, 254],
  },
});


  doc.save("AI_Interview_Report.pdf");
};

  async function exportReport() {
    setExporting(true)
    setExportError('')
    try {
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
      downloadPDF(jsPDF, autoTable)
    } catch {
      setExportError('The PDF couldn’t be generated. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  return <>
    <PageHeading title="Interview report" description="Review your overall performance and feedback on each answer." back={{ to: '/history', label: 'Interview history' }} action={
      <button className="button button-primary" type="button" onClick={exportReport} disabled={exporting}>{exporting ? <><Spinner /> Generating PDF…</> : <><Download size={17} /> Download PDF</>}</button>
    } />
    <Notice>{exportError}</Notice>

    <div className="report-grid">
      <div className="report-summary">
        <section className="panel report-panel score-panel">
          <h2>Overall score</h2>
          <div className="score-ring" aria-label={finalScore + ' out of 10'}>
            <CircularProgressbar value={finalScore * 10} text={finalScore + '/10'} styles={buildStyles({
              textSize: '19px', pathColor: 'var(--accent)', textColor: 'var(--text)', trailColor: 'var(--line)',
            })} />
          </div>
          <strong>{performanceText}</strong>
          <p>{shortTagline}</p>
        </section>

        <section className="panel report-panel">
          <h2>Skill evaluation</h2>
          <div className="report-skills">{skills.map(({ label, value }) => <div key={label}>
            <div><label htmlFor={'skill-' + label}>{label}</label><strong>{value}/10</strong></div>
            <progress id={'skill-' + label} max={10} value={value} />
          </div>)}</div>
        </section>
      </div>

      <div className="report-details">
        <section className="panel report-panel trend-panel">
          <h2><Activity size={19} /> Performance trend</h2>
          <p>Score by question</p>
          {questionScoreData.length > 0 ? <div className="trend-chart">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 420, height: 230 }}>
              <AreaChart data={questionScoreData} margin={{ top: 8, right: 18, left: 0, bottom: 0 }}>
                <defs><linearGradient id="report-area-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={0.34} /><stop offset="100%" stopColor="var(--accent)" stopOpacity={0.025} /></linearGradient></defs>
                <CartesianGrid stroke="var(--line)" strokeDasharray="4 5" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
                <YAxis domain={[0, 10]} width={32} axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10 }} labelStyle={{ color: 'var(--text)' }} itemStyle={{ color: 'var(--accent)' }} />
                <Area type="monotone" dataKey="score" name="Score" stroke="var(--accent)" fill="url(#report-area-fill)" strokeWidth={3} dot={{ r: 3, fill: 'var(--accent)' }} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div> : <p className="report-no-trend">Scores will appear here when question feedback is available.</p>}
        </section>

        {questionWiseScore.length ? <section className="panel report-panel">
          <h2><ListChecks size={19} /> Question breakdown</h2>
          <ol className="breakdown-list">{questionWiseScore.map((question, index) => <li key={index} className="breakdown-item">
            <div className="breakdown-head"><div><span>Question {index + 1}</span><h3>{question.question || 'Question not available'}</h3></div><span className="pill">{question.score ?? 0}/10</span></div>
            <div className="breakdown-feedback"><h4><Sparkles size={15} /> AI feedback</h4><p>{question.feedback?.trim() || 'No feedback available for this question.'}</p></div>
          </li>)}</ol>
        </section> : <EmptyState icon={ListChecks} title="No question scores yet" description="Question feedback appears here when it’s available." />}
      </div>
    </div>
  </>
}
