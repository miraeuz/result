/** Settings the shared result components read. The viewer has no exams of its own. */
export const examConfig = {
  brand: {
    academy: "Python Academy",
    application: "Natijalar",
    title: "result.json koʻruvchisi",
    tagline: "Imtihon natijasi faylini yuklang va tahlilini koʻring.",
  },
  passPercent: 60,
  revealAnswersInResults: true,
  storage: { prefsKey: "pa-exam:prefs" },
};

export type ExamConfig = typeof examConfig;
