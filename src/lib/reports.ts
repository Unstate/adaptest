import PDFDocument from "pdfkit";
import { prisma } from "./db";
export async function buildSessionPdf(sessionId:string){
  const session = await prisma.testSession.findUniqueOrThrow({where:{id:sessionId}, include:{candidate:true, vacancy:{include:{company:true}}, test:true, result:true, suspiciousEvents:true, answers:{include:{question:{include:{topic:true, options:true}}}}, topicResults:{include:{topic:true}}}});
  const chunks: Buffer[] = []; const doc = new PDFDocument({margin:40, size:"A4"}); doc.on("data", c=>chunks.push(Buffer.from(c)));
  const done = new Promise<Buffer>(resolve=>doc.on("end",()=>resolve(Buffer.concat(chunks))));
  doc.fontSize(16).text("Individual technical assessment report", {align:"center"}); doc.moveDown();
  doc.fontSize(10).text(`Generated: ${new Date().toLocaleString("ru-RU")}`); doc.text(`Candidate: ${session.candidate.fullName} (${session.candidate.email})`); doc.text(`Company: ${session.vacancy.company.name}`); doc.text(`Vacancy: ${session.vacancy.title}`); doc.text(`Test: ${session.test.title}`); doc.text(`Started: ${session.startedAt?.toLocaleString("ru-RU") || "-"}`); doc.text(`Completed: ${session.completedAt?.toLocaleString("ru-RU") || "-"}`); doc.moveDown();
  if(session.result){ doc.fontSize(12).text(`Total: ${session.result.totalPercent}% | Level: ${session.result.calculatedLevel}`); doc.text(`Recommendation: ${session.result.recommendation}`); doc.text(`Strengths: ${(session.result.strengths as string[]).join(", ") || "-"}`); doc.text(`Weaknesses: ${(session.result.weaknesses as string[]).join(", ") || "-"}`); }
  doc.moveDown().fontSize(12).text("Topic results"); session.topicResults.forEach(r=>doc.fontSize(10).text(`${r.topic.title}: ${r.percent}% (${r.score}/${r.maxScore}), mastery ${r.masteryScore.toFixed(2)}`));
  doc.moveDown().fontSize(12).text(`Suspicious events: ${session.suspiciousEvents.length}`); session.suspiciousEvents.forEach(e=>doc.fontSize(9).text(`${e.createdAt.toLocaleString("ru-RU")} ${e.type} ${JSON.stringify(e.metadata || {})}`));
  doc.addPage().fontSize(12).text("Questions and answers"); session.answers.forEach((a,i)=>{ doc.moveDown(0.5).fontSize(9).text(`${i+1}. [${a.question.topic.title}] difficulty ${a.question.difficulty}: ${a.question.text}`); doc.text(`Answer: ${a.answerText || JSON.stringify(a.selectedOptionIds)}`); doc.text(`Correct: ${a.isCorrect ? "yes" : "no"}; score ${a.score}/${a.maxScore}; time ${a.timeSpentSec}s`); });
  doc.end(); return done;
}
