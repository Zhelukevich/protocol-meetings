import type { Report } from "../../lib/schemas";
export const example =
  "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";
export const demoReport: Report = {
  summary: "Команда договорилась выпустить первую версию в пятницу.",
  tasks: [
    {
      title: "Подготовить макет",
      assignee: "Аня",
      deadline: null,
      evidence: "Аня подготовит макет",
    },
    {
      title: "Проверить форму",
      assignee: "Борис",
      deadline: null,
      evidence: "Борис проверит форму",
    },
  ],
};
