import fs from "node:fs/promises";

const sourcePath = new URL("../../data/cityu_msaib_sem_b_parsed.json", import.meta.url);
const snapshotPath = process.argv[2]
  ? new URL(`file:///${process.argv[2].replaceAll("\\", "/")}`)
  : new URL("../../tmp/sem-b-aims-snapshot-2026-12-12.json", import.meta.url);

const rows = JSON.parse(await fs.readFile(sourcePath, "utf8"));
const snapshot = JSON.parse(await fs.readFile(snapshotPath, "utf8"));
const snapshotCodes = new Set(snapshot.map((course) => course.course));

const firstByCode = new Map();
for (const row of rows) {
  if (!firstByCode.has(row["Course Code"])) firstByCode.set(row["Course Code"], row);
}

function isoDateRange(value) {
  const [start, end] = String(value || "").split(" - ");
  const toIso = (part) => {
    const [day, month, year] = String(part || "").split("/");
    return year && month && day ? `${year}-${month}-${day}` : "";
  };
  return { start: toIso(start), end: toIso(end) };
}

function clean(value) {
  return String(value ?? "").replace(/^:/, "").trim();
}

const preserved = rows.filter((row) => {
  if (!snapshotCodes.has(row["Course Code"])) return true;
  return !/\bMSAIB\b/i.test(row["Restrictions / Notes"] || "");
});

const refreshed = snapshot.flatMap((course) => {
  const template = firstByCode.get(course.course) || {};
  const subject = course.course.match(/^[A-Z]+/)?.[0] || "";
  const number = course.course.slice(subject.length);
  return course.sections.map((section) => {
    const dates = isoDateRange(section.meetingDate);
    return {
      Subject: subject,
      Course: number,
      "Course Code": course.course,
      "Course Title": course.title || template["Course Title"] || course.course,
      "Offering Academic Unit": template["Offering Academic Unit"] || "",
      CRN: clean(section.crn),
      Section: clean(section.section),
      Credit: clean(section.credit),
      Campus: clean(section.campus),
      WEB: clean(section.web),
      Level: clean(section.level),
      Available: clean(section.available),
      Capacity: clean(section.capacity),
      "Waitlist Available": clean(section.waitlistAvailable),
      "Meeting Date": clean(section.meetingDate),
      Day: clean(section.day),
      Time: clean(section.time),
      Building: clean(section.building),
      Room: clean(section.room),
      Instructor: clean(section.instructor),
      "Medium of Instruction": clean(section.medium),
      "Start Date": dates.start,
      "End Date": dates.end,
      "Prerequisites / Precursors": template["Prerequisites / Precursors"] || "Nil",
      "Exclusive Course": template["Exclusive Course"] || "Nil",
      "Restrictions / Notes": [...new Set(section.notes || [])].join("; "),
      "As Of": clean(course.asOf).replace(/\s+/g, " "),
      "Source URL": `https://banweb.cityu.edu.hk/pls/PROD/hwscrssh_cityu.P_DispOneSection?term=202702&subj=${subject}&crse=${number}&camp=%&web_avail=`,
    };
  });
});

await fs.writeFile(sourcePath, `${JSON.stringify([...preserved, ...refreshed], null, 2)}\n`, "utf8");
console.log(`Merged ${snapshot.length} courses / ${refreshed.length} MSAIB sections into ${sourcePath.pathname}`);
