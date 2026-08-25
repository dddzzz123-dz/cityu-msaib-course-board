import fs from "node:fs/promises";

const dataUrl = new URL("../src/data/courses.json", import.meta.url);
const data = JSON.parse(await fs.readFile(dataUrl, "utf8"));
const errors = [];
const warnings = [];
const validTerms = new Set(["A", "B"]);
const validCategories = new Set(["AI Core", "Business Core", "Elective"]);
const validDays = new Set(["M", "T", "W", "R", "F", "S"]);
const timePattern = /^([01]\d|2[0-3]):[0-5]\d - ([01]\d|2[0-3]):[0-5]\d$/;

const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

if (!/^\d{4}-\d{2}-\d{2}$/.test(data.meta?.updated || "")) {
  fail("meta.updated must use YYYY-MM-DD format");
}

const courseCodes = new Set();
const crnsByTerm = { A: new Set(), B: new Set() };
const sectionsByTerm = { A: 0, B: 0 };
const coursesByTerm = { A: 0, B: 0 };

for (const course of data.courses || []) {
  if (!course.code || !course.title) fail("Every course needs code and title");
  if (courseCodes.has(course.code)) fail(`Duplicate course code: ${course.code}`);
  courseCodes.add(course.code);
  if (!validCategories.has(course.category)) fail(`${course.code}: invalid category ${course.category}`);
  if (course.officialSource && !course.officialSource.includes("/202627/")) {
    warn(`${course.code}: official source is not pinned to 2026/27`);
  }

  for (const [term, offering] of Object.entries(course.offerings || {})) {
    if (!validTerms.has(term)) {
      fail(`${course.code}: invalid term ${term}`);
      continue;
    }
    coursesByTerm[term] += 1;
    for (const section of offering.sections || []) {
      sectionsByTerm[term] += 1;
      if (!section.crn || !section.section) fail(`${course.code} ${term}: section needs CRN and section code`);
      if (crnsByTerm[term].has(section.crn)) fail(`${term}: duplicate CRN ${section.crn}`);
      crnsByTerm[term].add(section.crn);
      if (section.day && !validDays.has(section.day)) fail(`${course.code} ${section.section}: invalid day ${section.day}`);
      if (section.time && !timePattern.test(section.time)) fail(`${course.code} ${section.section}: invalid time ${section.time}`);
      if ((section.day && !section.time) || (!section.day && section.time)) {
        fail(`${course.code} ${section.section}: day and time must either both exist or both be empty`);
      }
    }
  }
}

for (const term of validTerms) {
  const meta = data.meta?.terms?.[term];
  if (!meta) {
    fail(`Missing meta.terms.${term}`);
    continue;
  }
  if (meta.courseCount !== coursesByTerm[term]) {
    fail(`${term}: meta courseCount ${meta.courseCount} != actual ${coursesByTerm[term]}`);
  }
  if (meta.sectionCount !== sectionsByTerm[term]) {
    fail(`${term}: meta sectionCount ${meta.sectionCount} != actual ${sectionsByTerm[term]}`);
  }
  const defaults = data.meta?.defaultSelections?.[term];
  if (!Array.isArray(defaults) || defaults.length === 0) {
    fail(`${term}: defaultSelections must be a non-empty array`);
  } else {
    for (const crn of defaults) {
      if (!crnsByTerm[term].has(crn)) fail(`${term}: default CRN ${crn} does not exist`);
    }
  }
}

for (const [term, notice] of Object.entries(data.meta?.registrationNotices || {})) {
  if (!validTerms.has(term)) {
    fail(`registrationNotices: invalid term ${term}`);
    continue;
  }
  if (!notice.title || !notice.message) fail(`${term}: registration notice needs title and message`);
  if (!notice.effectiveUntil || Number.isNaN(Date.parse(notice.effectiveUntil))) {
    fail(`${term}: registration notice effectiveUntil must be a valid ISO date-time`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(notice.issuedOn || "")) {
    fail(`${term}: registration notice issuedOn must use YYYY-MM-DD format`);
  }
  if (!Array.isArray(notice.lockedCrns) || notice.lockedCrns.length === 0) {
    fail(`${term}: registration notice lockedCrns must be a non-empty array`);
    continue;
  }
  const seenLockedCrns = new Set();
  for (const crn of notice.lockedCrns) {
    if (seenLockedCrns.has(crn)) fail(`${term}: duplicate locked CRN ${crn}`);
    seenLockedCrns.add(crn);
    if (!crnsByTerm[term].has(crn)) fail(`${term}: locked CRN ${crn} does not exist`);
  }
}

const requirements = data.meta?.requirements;
if (!requirements || requirements.totalCredits !== requirements.aiCore?.credits + requirements.businessCore?.credits + requirements.electives?.credits) {
  fail("Programme requirement credits do not add up to totalCredits");
}
for (const code of [...(requirements?.aiCore?.courses || []), ...(requirements?.businessCore?.courses || [])]) {
  if (!courseCodes.has(code) && !Object.values(data.meta?.unavailable || {}).flat().some((item) => item.code === code)) {
    warn(`Requirement course ${code} is neither offered nor listed as unavailable`);
  }
}

for (const message of warnings) console.warn(`WARN: ${message}`);
if (errors.length) {
  for (const message of errors) console.error(`ERROR: ${message}`);
  process.exitCode = 1;
} else {
  console.log(`Validated ${courseCodes.size} courses; A ${coursesByTerm.A}/${sectionsByTerm.A}, B ${coursesByTerm.B}/${sectionsByTerm.B}.`);
}
